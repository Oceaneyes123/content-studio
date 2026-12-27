"""Non-destructive media probing, streaming SHA-256, and 16 kHz mono WAV extraction."""

from __future__ import annotations

import hashlib
import json
import os
import subprocess
from pathlib import Path
from typing import Any

from .config import ensure_dir


def sha256_file(path: str | Path, chunk_size: int = 1024 * 1024) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while True:
            chunk = f.read(chunk_size)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def parse_fps(rate_str: str | None) -> float:
    if not rate_str or rate_str == "0/0":
        return 0.0
    if "/" in rate_str:
        num_s, den_s = rate_str.split("/", 1)
        try:
            den = float(den_s)
            return round(float(num_s) / den, 3) if den > 0 else 0.0
        except ValueError:
            return 0.0
    try:
        return round(float(rate_str), 3)
    except ValueError:
        return 0.0


def probe_media(path: str | Path, ffprobe_bin: str = "ffprobe") -> dict[str, Any]:
    file_path = Path(path)
    if not file_path.is_file():
        raise FileNotFoundError(f"Media file not found: {file_path}")

    proc = subprocess.run(
        [
            ffprobe_bin,
            "-v",
            "error",
            "-show_entries",
            "format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,sample_rate,channels",
            "-of",
            "json",
            str(file_path),
        ],
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"ffprobe failed: {proc.stderr.strip() or 'unknown error'}")

    data = json.loads(proc.stdout or "{}")
    streams = data.get("streams", [])
    fmt = data.get("format", {})

    video_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
    audio_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)

    duration_sec = float(fmt.get("duration") or 0.0)
    size_bytes = int(fmt.get("size") or file_path.stat().st_size)
    fps = 0.0
    if video_stream:
        fps = parse_fps(video_stream.get("avg_frame_rate")) or parse_fps(video_stream.get("r_frame_rate"))

    return {
        "filePath": str(file_path.resolve()),
        "fileSizeBytes": size_bytes,
        "durationMs": int(round(duration_sec * 1000)),
        "hasVideo": video_stream is not None,
        "hasAudio": audio_stream is not None,
        "width": int(video_stream.get("width") or 0) if video_stream else 0,
        "height": int(video_stream.get("height") or 0) if video_stream else 0,
        "fps": fps,
        "videoCodec": video_stream.get("codec_name") if video_stream else None,
        "audioCodec": audio_stream.get("codec_name") if audio_stream else None,
        "sampleRate": int(audio_stream.get("sample_rate") or 0) if audio_stream else 0,
        "channels": int(audio_stream.get("channels") or 0) if audio_stream else 0,
    }


def extract_audio_wav(
    source_path: str | Path,
    dest_wav_path: str | Path,
    ffmpeg_bin: str = "ffmpeg",
    timeout_seconds: int | None = None,
) -> dict[str, Any]:
    """Extract 16 kHz mono PCM WAV atomically without modifying the original source video."""
    src = Path(source_path)
    dst = Path(dest_wav_path)
    ensure_dir(dst.parent)
    tmp = dst.with_suffix(dst.suffix + ".tmp")

    meta = probe_media(src)
    if not meta["hasAudio"]:
        raise RuntimeError("Source video has no audio track to transcribe.")

    if timeout_seconds is None:
        timeout_seconds = max(120, int((meta["durationMs"] / 1000.0) * 1.5) + 60)

    cmd = [
        ffmpeg_bin,
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(src),
        "-vn",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-c:a",
        "pcm_s16le",
        "-f",
        "wav",
        str(tmp),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout_seconds, check=False)
    if proc.returncode != 0:
        tmp.unlink(missing_ok=True)
        raise RuntimeError(f"Audio extraction failed: {proc.stderr.strip() or 'ffmpeg error'}")

    os.replace(tmp, dst)
    wav_hash = sha256_file(dst)
    return {
        "audioWavPath": str(dst.resolve()),
        "audioSha256": wav_hash,
        "durationMs": meta["durationMs"],
    }
