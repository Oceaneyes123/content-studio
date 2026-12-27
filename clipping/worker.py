"""Clipping Studio HTTP pull worker daemon (single GPU concurrency, expiring leases, resumable)."""

from __future__ import annotations

import argparse
import json
import os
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
from .ingest import extract_audio_wav, probe_media, sha256_file
from .render import render_clip
from .transcribe import transcribe_audio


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

    def complete(self, job_id: str, lease_id: str, result: dict[str, Any], log_path: str = "") -> None:
        self._post("complete", {"jobId": job_id, "leaseId": lease_id, "result": result, "logPath": log_path[:500]})

    def fail(
        self,
        job_id: str,
        lease_id: str,
        error_code: str,
        message: str,
        retryable: bool,
        log_path: str = "",
    ) -> None:
        try:
            self._post(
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
        except Exception:
            pass

    def call_llm(self, system_prompt: str, user_prompt: str) -> tuple[str, str, str]:
        res = self._post(
            "llm",
            {"systemPrompt": system_prompt, "userPrompt": user_prompt},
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


def _execute_job(
    job: dict[str, Any],
    media_root: Path,
    allowed_roots: list[Path],
    progress: Any,
    llm_proxy_fn: Any | None = None,
) -> dict[str, Any]:
    job_type = job["type"]
    entity_id = job["entityId"]
    payload = job.get("payload") or {}
    roots = [media_root, *allowed_roots]

    if job_type == "INGEST_PROBE":
        src = _assert_allowed(payload["localFilePath"], roots, "Source video")
        progress(15, "Probing video metadata")
        meta = probe_media(src)
        progress(55, "Computing source SHA-256")
        file_hash = sha256_file(src)
        return {**meta, "fileSha256": file_hash}

    if job_type == "EXTRACT_TRANSCRIBE":
        src = _assert_allowed(payload["localFilePath"], roots, "Source video")
        src_dir = ensure_dir(media_root / "sources" / entity_id)
        wav_path = src_dir / "audio_16k.wav"
        progress(5, "Extracting 16 kHz mono WAV")
        ext = extract_audio_wav(src, wav_path)
        asr = transcribe_audio(
            wav_path,
            src_dir,
            audio_sha256=ext["audioSha256"],
            on_progress=progress,
        )
        return {**ext, **asr}

    if job_type == "RECOMMEND_CANDIDATES":
        words_path = _assert_allowed(payload["wordsJsonPath"], roots, "Transcript JSON")
        wav_raw = payload.get("audioWavPath")
        wav_path = _assert_allowed(wav_raw, roots, "Audio WAV") if wav_raw else None
        progress(15, "Chunking transcript & scoring hooks")
        return recommend_candidates(
            words_path,
            audio_wav_path=wav_path,
            campaign_rules=payload.get("campaignRules") or None,
            llm_proxy_fn=llm_proxy_fn,
        )

    if job_type == "ANALYZE_SCENES_FACES":
        src = _assert_allowed(payload["sourceVideoPath"], roots, "Source video")
        words_raw = payload.get("wordsJsonPath")
        words_path = _assert_allowed(words_raw, roots, "Transcript JSON") if words_raw else None
        clip_dir = ensure_dir(media_root / "clips" / entity_id)
        framing_json = clip_dir / "framing.json"
        progress(15, "Detecting shot cuts & active speaker")
        return analyze_clip_framing(
            src,
            framing_json,
            int(payload["startMs"]),
            int(payload["endMs"]),
            words_json_path=words_path,
        )

    if job_type in ("RENDER_PREVIEW", "RENDER_FINAL"):
        is_preview = job_type == "RENDER_PREVIEW"
        src = _assert_allowed(payload["sourceVideoPath"], roots, "Source video")
        words_raw = payload.get("wordsJsonPath")
        words_path = _assert_allowed(words_raw, roots, "Transcript JSON") if words_raw else None
        framing_raw = payload.get("framingDataPath")
        framing_path = _assert_allowed(framing_raw, roots, "Framing JSON") if framing_raw else None
        wm_raw = payload.get("watermarkAssetPath")
        wm_path = _assert_allowed(wm_raw, roots, "Watermark asset") if wm_raw else None

        clip_dir = ensure_dir(media_root / "clips" / entity_id)
        rev = int(payload.get("revision") or 1)
        out_file = clip_dir / (f"preview-r{rev}.mp4" if is_preview else f"export-r{rev}.mp4")
        progress(20, "Rendering 540p proxy" if is_preview else "Rendering 1080×1920 final MP4")
        return render_clip(
            src,
            out_file,
            int(payload["startMs"]),
            int(payload["endMs"]),
            words_json_path=words_path,
            framing_data_path=framing_path,
            framing_mode=str(payload.get("framingMode") or "AUTO_ACTIVE_SPEAKER"),
            manual_framing_json=payload.get("manualFramingJson") or None,
            segments_json=payload.get("segmentsJson"),
            caption_template=str(payload.get("captionTemplate") or "hormozi-pop"),
            caption_overrides_json=payload.get("captionOverridesJson") or None,
            hook_banner_text=str(payload.get("hookBannerText") or ""),
            denoise_audio=bool(payload.get("denoiseAudio")),
            target_lufs=float(payload.get("targetLufs") or -14.0),
            watermark_asset_path=wm_path,
            is_preview=is_preview,
        )

    raise RuntimeError(f"Unsupported job type: {job_type}")


def run_worker(server_url: str, token: str, once: bool = False, poll_interval: float = 3.0) -> int:
    worker_id = f"{socket.gethostname()}-{os.getpid()}"
    client = WorkerClient(server_url, token, worker_id)
    report = doctor_report()
    capabilities = ["ffmpeg", "opencv"]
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

        job_id = job["id"]
        lease_id = claimed["leaseId"]
        media_root = Path(claimed["mediaRoot"])
        allowed_roots = [Path(p) for p in (claimed.get("allowedSourceRoots") or []) if isinstance(p, str) and p.strip()]
        log_file = media_root / "logs" / f"job-{job_id}.log"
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
            result = _execute_job(job, media_root, allowed_roots, progress, llm_proxy_fn=client.call_llm)
            warning = result.get("fallbackWarning") if isinstance(result, dict) else None
            if warning:
                _append_job_log(log_file, f"WARNING: {warning}")
            _append_job_log(log_file, f"Completed {job['type']}")
            client.complete(job_id, lease_id, result, log_path=log_path_str)
            print(f"[clipping-worker] completed {job['type']} ({job_id})", flush=True)
        except Exception as exc:
            msg = sanitize_log_text(str(exc))
            _append_job_log(log_file, f"FAILED {type(exc).__name__}: {msg}")
            print(f"[clipping-worker] failed {job['type']} ({job_id}): {msg}", flush=True)
            retryable = isinstance(exc, (TimeoutError, urllib.error.URLError, ConnectionError))
            client.fail(job_id, lease_id, type(exc).__name__, msg, retryable=retryable, log_path=log_path_str)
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
