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
from pathlib import Path
from typing import Any

from .config import doctor_report, ensure_dir, sanitize_log_text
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

    def heartbeat(self, job_id: str, lease_id: str, progress_pct: int, stage_label: str) -> None:
        try:
            self._post(
                "heartbeat",
                {
                    "jobId": job_id,
                    "leaseId": lease_id,
                    "progressPct": max(0, min(100, int(progress_pct))),
                    "stageLabel": stage_label[:200],
                },
                timeout=10,
            )
        except Exception:
            pass

    def complete(self, job_id: str, lease_id: str, result: dict[str, Any]) -> None:
        self._post("complete", {"jobId": job_id, "leaseId": lease_id, "result": result})

    def fail(self, job_id: str, lease_id: str, error_code: str, message: str, retryable: bool) -> None:
        try:
            self._post(
                "fail",
                {
                    "jobId": job_id,
                    "leaseId": lease_id,
                    "errorCode": error_code,
                    "message": sanitize_log_text(message)[:900],
                    "retryable": retryable,
                },
            )
        except Exception:
            pass


def _execute_job(
    job: dict[str, Any],
    media_root: Path,
    progress: Any,
) -> dict[str, Any]:
    job_type = job["type"]
    entity_id = job["entityId"]
    payload = job.get("payload") or {}

    if job_type == "INGEST_PROBE":
        src = Path(payload["localFilePath"])
        progress(15, "Probing video metadata")
        meta = probe_media(src)
        progress(55, "Computing source SHA-256")
        file_hash = sha256_file(src)
        return {**meta, "fileSha256": file_hash}

    if job_type == "EXTRACT_TRANSCRIBE":
        src = Path(payload["localFilePath"])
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
        progress(15, "Chunking transcript & scoring hooks")
        return recommend_candidates(
            payload["wordsJsonPath"],
            audio_wav_path=payload.get("audioWavPath") or None,
            campaign_rules=payload.get("campaignRules") or None,
        )

    if job_type == "ANALYZE_SCENES_FACES":
        clip_dir = ensure_dir(media_root / "clips" / entity_id)
        framing_json = clip_dir / "framing.json"
        progress(15, "Detecting shot cuts & active speaker")
        return analyze_clip_framing(
            payload["sourceVideoPath"],
            framing_json,
            int(payload["startMs"]),
            int(payload["endMs"]),
            words_json_path=payload.get("wordsJsonPath") or None,
        )

    if job_type in ("RENDER_PREVIEW", "RENDER_FINAL"):
        is_preview = job_type == "RENDER_PREVIEW"
        clip_dir = ensure_dir(media_root / "clips" / entity_id)
        rev = int(payload.get("revision") or 1)
        out_file = clip_dir / (f"preview-r{rev}.mp4" if is_preview else f"export-r{rev}.mp4")
        progress(20, "Rendering 540p proxy" if is_preview else "Rendering 1080×1920 final MP4")
        return render_clip(
            payload["sourceVideoPath"],
            out_file,
            int(payload["startMs"]),
            int(payload["endMs"]),
            words_json_path=payload.get("wordsJsonPath") or None,
            framing_data_path=payload.get("framingDataPath") or None,
            framing_mode=str(payload.get("framingMode") or "AUTO_ACTIVE_SPEAKER"),
            manual_framing_json=payload.get("manualFramingJson") or None,
            segments_json=payload.get("segmentsJson"),
            caption_template=str(payload.get("captionTemplate") or "hormozi-pop"),
            caption_overrides_json=payload.get("captionOverridesJson") or None,
            hook_banner_text=str(payload.get("hookBannerText") or ""),
            denoise_audio=bool(payload.get("denoiseAudio")),
            target_lufs=float(payload.get("targetLufs") or -14.0),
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
        stop_hb = threading.Event()
        state = {"pct": 5, "label": f"Starting {job['type']}"}

        def progress(pct: int, label: str) -> None:
            state["pct"] = pct
            state["label"] = label
            client.heartbeat(job_id, lease_id, pct, label)

        def hb_loop() -> None:
            while not stop_hb.wait(25.0):
                client.heartbeat(job_id, lease_id, state["pct"], state["label"])

        hb_thread = threading.Thread(target=hb_loop, daemon=True)
        hb_thread.start()
        print(f"[clipping-worker] executing {job['type']} ({job_id})", flush=True)
        try:
            result = _execute_job(job, media_root, progress)
            client.complete(job_id, lease_id, result)
            print(f"[clipping-worker] completed {job['type']} ({job_id})", flush=True)
        except Exception as exc:
            msg = sanitize_log_text(str(exc))
            print(f"[clipping-worker] failed {job['type']} ({job_id}): {msg}", flush=True)
            retryable = isinstance(exc, (TimeoutError, urllib.error.URLError, ConnectionError))
            client.fail(job_id, lease_id, type(exc).__name__, msg, retryable=retryable)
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
