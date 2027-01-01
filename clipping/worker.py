"""Clipping Studio HTTP pull worker daemon (single GPU concurrency, expiring leases, resumable)."""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import socket
import sys
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .config import doctor_report, ensure_dir, is_within, sanitize_log_text
from .framing import analyze_clip_framing
from .highlights import recommend_candidates
from .ingest import extract_audio_wav, probe_media
from .render import render_clip
from .transcribe import transcribe_audio
from .verified_inputs import MAX_DEPENDENCY_BYTES, stage_file, stage_transcript


class WorkerClient:
    def __init__(self, server_url: str, token: str, worker_id: str) -> None:
        self.server_url = server_url.rstrip("/")
        self.token = token
        self.worker_id = worker_id

    def _post(self, action: str, payload: dict[str, Any], timeout: int = 30) -> dict[str, Any]:
        req = urllib.request.Request(
            f"{self.server_url}/api/clipping/worker/{action}",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.token}",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))

    def claim(self, capabilities: list[str]) -> dict[str, Any]:
        return self._post("claim", {"workerId": self.worker_id, "capabilities": capabilities})

    def heartbeat(
        self,
        job_id: str,
        lease_id: str,
        progress_pct: int,
        stage_label: str,
        log_path: str = "",
    ) -> None:
        try:
            self._post(
                "heartbeat",
                {
                    "jobId": job_id,
                    "leaseId": lease_id,
                    "progressPct": max(0, min(100, int(progress_pct))),
                    "stageLabel": stage_label[:200],
                    "logPath": log_path[:500],
                },
                timeout=10,
            )
        except Exception:
            pass

    def complete(self, job_id: str, lease_id: str, result: dict[str, Any], log_path: str = "") -> bool:
        response = self._post("complete", {"jobId": job_id, "leaseId": lease_id, "result": result, "logPath": log_path[:500]})

        return response.get("adopted") is True

    def fail(
        self,
        job_id: str,
        lease_id: str,
        error_code: str,
        message: str,
        retryable: bool,
        log_path: str = "",
    ) -> bool:
        try:
            receipt = self._post(
                "fail",
                {
                    "jobId": job_id,
                    "leaseId": lease_id,
                    "errorCode": error_code,
                    "message": sanitize_log_text(message)[:900],
                    "retryable": retryable,
                    "logPath": log_path[:500],
                },
            )
            return receipt.get("ok") is True
        except Exception:
            return False

    def call_llm(self, job_id: str, lease_id: str, system_prompt: str, user_prompt: str) -> tuple[str, str, str]:
        res = self._post(
            "llm",
            {"jobId": job_id, "leaseId": lease_id, "systemPrompt": system_prompt, "userPrompt": user_prompt},
            timeout=60,
        )
        return str(res.get("text", "")), str(res.get("provider", "server")), str(res.get("model", "configured"))


def _assert_allowed(file_path: str | Path, allowed_roots: list[Path], label: str) -> Path:
    target = Path(file_path)
    if not any(is_within(root, target) for root in allowed_roots):
        raise RuntimeError(f"{label} is outside allowed Clipping Studio roots.")
    return target


def _append_job_log(log_file: Path, message: str) -> None:
    try:
        ensure_dir(log_file.parent)
        stamp = datetime.now(timezone.utc).isoformat()
        with open(log_file, "a", encoding="utf-8") as fh:
            fh.write(f"[{stamp}] {sanitize_log_text(message)}\n")
    except Exception:
        pass


def _job_component(value: str) -> str:
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,120}", value):
        raise RuntimeError("Invalid clipping job identity.")
    return value


def _attempt_directory(job: dict[str, Any], media_root: Path, lease_id: str) -> Path:
    return (media_root.resolve() / "clips" / _job_component(job["entityId"])
            / "attempts" / _job_component(job["id"]) / _job_component(lease_id))


def _staging_directory(job: dict[str, Any], media_root: Path, lease_id: str) -> Path:
    return media_root.resolve() / "staging" / _job_component(job["id"]) / _job_component(lease_id)


def _discard_attempt(job: dict[str, Any], media_root: Path, lease_id: str) -> None:
    staging = _staging_directory(job, media_root, lease_id)
    if staging.resolve() == staging:
        shutil.rmtree(staging, ignore_errors=True)
    if job["type"] in ("ANALYZE_SCENES_FACES", "RENDER_PREVIEW", "RENDER_FINAL"):
        attempt = _attempt_directory(job, media_root, lease_id)
        if attempt.resolve() == attempt:
            shutil.rmtree(attempt, ignore_errors=True)
    elif job["type"] == "EXTRACT_TRANSCRIBE":
        wav = _audio_path(job, media_root, lease_id)
        if wav.resolve() == wav:
            wav.unlink(missing_ok=True)


def _audio_path(job: dict[str, Any], media_root: Path, lease_id: str) -> Path:
    return (media_root.resolve() / "sources" / _job_component(job["entityId"]) / "audio"
            / f"{_job_component(job['id'])}-{_job_component(lease_id)}.wav")


def _no_provider(_system: str, _user: str) -> tuple[str, str, str]:
    raise RuntimeError("Recommendation provider requires an authorized worker lease.")


def _execute_job(
    job: dict[str, Any],
    media_root: Path,
    allowed_roots: list[Path],
    progress: Any,
    llm_proxy_fn: Any | None = None,
    *,
    lease_id: str,
) -> dict[str, Any]:
    job_type = job["type"]
    payload = job.get("payload") or {}
    roots = [media_root, *allowed_roots]
    ensure_dir(media_root)

    staging = _staging_directory(job, media_root, lease_id)
    if staging.resolve() != staging:
        raise RuntimeError("The worker staging path is outside its attempt directory.")
    staging.mkdir(parents=True, exist_ok=False)
    try:
        stage = staging
        if job_type == "INGEST_PROBE":
            if not payload.get("expectedSourceSha256"):
                raise RuntimeError("This ingest job requires the updated dashboard.")
            source = stage / ("source" + Path(payload["localFilePath"]).suffix)
            progress(10, "Verifying source video bytes")
            digest = stage_file(payload["localFilePath"], roots, source, "Source video", expected_sha256=None)
            progress(55, "Probing verified video")
            return {**probe_media(source), "fileSha256": digest}

        if not payload.get("sourceId"):
            raise RuntimeError("Missing verified source identity. Re-queue using the updated dashboard.")
        expected = str(payload.get("sourceSha256") or "")
        source = stage / ("source" + Path(payload["sourceVideoPath"]).suffix)
        progress(10, "Verifying source video bytes")
        digest = stage_file(payload["sourceVideoPath"], roots, source, "Source video", expected_sha256=expected)

        if job_type == "EXTRACT_TRANSCRIBE":
            wav = _audio_path(job, media_root, lease_id)
            if wav.resolve() != wav or wav.exists():
                raise RuntimeError("The audio output path is already in use.")
            progress(15, "Extracting 16 kHz mono WAV")
            ext = extract_audio_wav(source, wav)
            asr = transcribe_audio(
                wav,
                wav.parent.parent,
                audio_sha256=ext["audioSha256"],
                on_progress=progress,
            )
            return {**asr, **ext, "sourceFileSha256": digest}

        words = stage_transcript(payload, roots, stage)
        if job_type == "RECOMMEND_CANDIDATES":
            wav = None
            if payload.get("audioWavPath"):
                wav = stage / "audio.wav"
                stage_file(payload["audioWavPath"], roots, wav, "Transcript audio",
                           expected_sha256=str(payload.get("audioSha256") or ""))
            progress(15, "Chunking verified transcript & scoring hooks")
            return recommend_candidates(
                words, audio_wav_path=wav, campaign_rules=payload.get("campaignRules") or None,
                llm_proxy_fn=llm_proxy_fn or _no_provider,
            )

        attempt = _attempt_directory(job, media_root, lease_id)
        if attempt.resolve() != attempt:
            raise RuntimeError("The worker attempt path is outside its artifact directory.")
        attempt.mkdir(parents=True, exist_ok=False)
        if job_type == "ANALYZE_SCENES_FACES":
            progress(15, "Detecting shot cuts & active speaker")
            return analyze_clip_framing(
                source, attempt / "framing.json", int(payload["startMs"]), int(payload["endMs"]),
                words_json_path=words,
            )
        if job_type not in ("RENDER_PREVIEW", "RENDER_FINAL"):
            raise RuntimeError(f"Unsupported job type: {job_type}")
        is_preview = job_type == "RENDER_PREVIEW"
        framing = None
        if payload.get("framingDataPath"):
            framing = stage / "framing.json"
            stage_file(payload["framingDataPath"], roots, framing, "Framing data",
                       expected_sha256=str(payload.get("framingSha256") or ""), max_bytes=MAX_DEPENDENCY_BYTES)
        watermark = None
        if payload.get("watermarkAssetPath"):
            watermark = stage / ("watermark" + Path(payload["watermarkAssetPath"]).suffix)
            stage_file(payload["watermarkAssetPath"], roots, watermark, "Watermark",
                       expected_sha256=str(payload.get("watermarkSha256") or ""), max_bytes=MAX_DEPENDENCY_BYTES)

        progress(20, "Rendering 540p proxy" if is_preview else "Rendering 1080×1920 final MP4")
        return render_clip(
            source, attempt / ("preview.mp4" if is_preview else "export.mp4"),
            int(payload["startMs"]), int(payload["endMs"]),
            words_json_path=words,
            framing_data_path=framing,
            framing_mode=str(payload.get("framingMode") or "AUTO_ACTIVE_SPEAKER"),
            manual_framing_json=payload.get("manualFramingJson") or None,
            segments_json=payload.get("segmentsJson"),
            caption_template=str(payload.get("captionTemplate") or "hormozi-pop"),
            caption_overrides_json=payload.get("captionOverridesJson") or None,
            hook_banner_text=str(payload.get("hookBannerText") or ""),
            denoise_audio=bool(payload.get("denoiseAudio")),
            target_lufs=float(payload.get("targetLufs") or -14.0),
            watermark_asset_path=watermark,
            is_preview=is_preview,
        )
    finally:
        shutil.rmtree(staging, ignore_errors=True)


def run_worker(server_url: str, token: str, once: bool = False, poll_interval: float = 3.0) -> int:
    worker_id = f"{socket.gethostname()}-{os.getpid()}"
    client = WorkerClient(server_url, token, worker_id)
    report = doctor_report()
    capabilities = ["ffmpeg", "opencv", "verified-clipping-v3"]
    if report["gpu"]["cudaDeviceCount"] > 0:
        capabilities.append("cuda")
    if report["gpu"]["videoEncoder"] == "h264_nvenc":
        capabilities.append("nvenc")

    print(f"[clipping-worker] started {worker_id} -> {server_url} ({', '.join(capabilities)})", flush=True)

    while True:
        try:
            claimed = client.claim(capabilities)
        except urllib.error.HTTPError as exc:
            print(f"[clipping-worker] claim HTTP {exc.code}", flush=True)
            if once:
                return 1
            time.sleep(poll_interval)
            continue
        except Exception as exc:
            print(f"[clipping-worker] waiting for server: {sanitize_log_text(str(exc))}", flush=True)
            if once:
                return 1
            time.sleep(poll_interval)
            continue

        job = claimed.get("job")
        if not job:
            if once:
                return 0
            time.sleep(poll_interval)
            continue

        if claimed.get("protocol") != "verified-clipping-v3":
            print("[clipping-worker] Dashboard must support verified-clipping-v3.", flush=True)
            return 1

        job_id = job["id"]
        lease_id = claimed["leaseId"]
        media_root = Path(claimed["mediaRoot"])
        allowed_roots = [Path(p) for p in (claimed.get("allowedSourceRoots") or []) if isinstance(p, str) and p.strip()]
        if retired_lease := claimed.get("retiredLeaseId"):
            _discard_attempt(job, media_root, retired_lease)
        log_file = media_root / "logs" / f"job-{job_id}-{lease_id}.log"
        log_path_str = str(log_file.resolve())
        stop_hb = threading.Event()
        state = {"pct": 5, "label": f"Starting {job['type']}"}

        def progress(pct: int, label: str) -> None:
            state["pct"] = pct
            state["label"] = label
            _append_job_log(log_file, f"{pct}% {label}")
            client.heartbeat(job_id, lease_id, pct, label, log_path=log_path_str)

        def hb_loop() -> None:
            while not stop_hb.wait(25.0):
                client.heartbeat(job_id, lease_id, state["pct"], state["label"], log_path=log_path_str)

        hb_thread = threading.Thread(target=hb_loop, daemon=True)
        hb_thread.start()
        _append_job_log(log_file, f"Claimed {job['type']} attempt={job.get('attempt', 1)}")
        print(f"[clipping-worker] executing {job['type']} ({job_id})", flush=True)
        try:
            result = _execute_job(
                job, media_root, allowed_roots, progress,
                llm_proxy_fn=lambda system, user: client.call_llm(job_id, lease_id, system, user),
                lease_id=lease_id,
            )
            warning = result.get("fallbackWarning") if isinstance(result, dict) else None
            if warning:
                _append_job_log(log_file, f"WARNING: {warning}")
            _append_job_log(log_file, f"Completed {job['type']}")
            if client.complete(job_id, lease_id, result, log_path=log_path_str):
                print(f"[clipping-worker] completed {job['type']} ({job_id})", flush=True)
            else:
                _discard_attempt(job, media_root, lease_id)
                print(f"[clipping-worker] discarded unadopted attempt {job_id}/{lease_id}", flush=True)
        except Exception as exc:
            msg = sanitize_log_text(str(exc))
            _append_job_log(log_file, f"FAILED {type(exc).__name__}: {msg}")
            print(f"[clipping-worker] failed {job['type']} ({job_id}): {msg}", flush=True)
            retryable = isinstance(exc, (TimeoutError, urllib.error.URLError, ConnectionError))
            if client.fail(job_id, lease_id, type(exc).__name__, msg, retryable=retryable, log_path=log_path_str):
                _discard_attempt(job, media_root, lease_id)
        finally:
            stop_hb.set()
            hb_thread.join(timeout=2.0)

        if once:
            return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Clipping Studio local media worker")
    parser.add_argument("--doctor", action="store_true", help="Print local GPU/FFmpeg/Python diagnostics")
    parser.add_argument("--once", action="store_true", help="Process at most one queued job and exit")
    parser.add_argument("--server", default=os.environ.get("CLIPPING_SERVER_URL", "http://127.0.0.1:3000"))
    parser.add_argument("--token", default=os.environ.get("CLIPPING_WORKER_TOKEN", ""))
    parser.add_argument("--poll", type=float, default=3.0)
    args = parser.parse_args(argv)

    if args.doctor:
        print(json.dumps(doctor_report(), indent=2))
        return 0

    if not args.token:
        print("Error: pass --token or set CLIPPING_WORKER_TOKEN.", file=sys.stderr)
        return 2

    return run_worker(args.server, args.token, once=args.once, poll_interval=args.poll)


if __name__ == "__main__":
    raise SystemExit(main())
