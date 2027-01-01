"""SHA-256 cached Faster Whisper transcription tuned for 4 GB VRAM GPUs with CPU fallback."""

from __future__ import annotations

import gc
import hashlib
import json
import os
import time
from pathlib import Path
from typing import Any, Callable
from uuid import uuid4

from .config import add_nvidia_dll_directories, ensure_dir, probe_gpu_status
from .ingest import sha256_file
from .verified_inputs import MAX_TRANSCRIPT_BYTES


def normalize_words(raw_segments: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Convert Faster Whisper float-second words into monotonic integer-ms entries."""
    words: list[dict[str, Any]] = []
    last_end = 0
    idx = 0
    for seg in raw_segments:
        for w in seg.get("words", []) or []:
            text = str(w.get("word", "")).strip()
            if not text:
                continue
            start_ms = max(0, int(round(float(w.get("start", 0.0)) * 1000)))
            end_ms = max(start_ms + 10, int(round(float(w.get("end", 0.0)) * 1000)))
            if start_ms < last_end:
                start_ms = last_end
            if end_ms <= start_ms:
                end_ms = start_ms + 10
            last_end = end_ms
            prob = w.get("probability")
            words.append(
                {
                    "index": idx,
                    "word": text,
                    "startMs": start_ms,
                    "endMs": end_ms,
                    "probability": round(float(prob), 4) if prob is not None else None,
                }
            )
            idx += 1
    return words


def _write_json_atomic(path: Path, payload: dict[str, Any]) -> None:
    ensure_dir(path.parent)
    tmp = path.with_name(f"{path.name}.{uuid4().hex}.tmp")
    try:
        tmp.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
        os.replace(tmp, path)
    finally:
        tmp.unlink(missing_ok=True)


def _cached_artifact(cache_path: Path, artifacts: Path, request: dict[str, Any]) -> dict[str, Any] | None:
    try:
        with cache_path.open("rb") as file:
            receipt = json.loads(file.read(16_385))
        version = receipt["version"]
        if receipt["request"] != request or not isinstance(version, str) or len(version) != 32 or any(c not in "0123456789abcdef" for c in version):
            return None
        directory = artifacts.resolve() / version
        words_path = directory / "words.json"
        segments_path = directory / "segments.json"
        if words_path.resolve(strict=True) != words_path or segments_path.resolve(strict=True) != segments_path:
            return None
        hashes = {}
        for key, path in (("wordsSha256", words_path), ("segmentsSha256", segments_path)):
            with path.open("rb") as file:
                raw = file.read(MAX_TRANSCRIPT_BYTES + 1)
            if len(raw) > MAX_TRANSCRIPT_BYTES or hashlib.sha256(raw).hexdigest() != receipt[key]:
                return None
            data = json.loads(raw)
            if data["audioSha256"] != request["audioSha256"] or data["asrModel"] != request["asrModel"]:
                return None
            if key == "wordsSha256":
                words = data
            hashes[key] = receipt[key]
        compute_type = words["computeType"]
        if compute_type not in (["cuda/int8_float16", "cpu/int8"] if request["useGpu"] else ["cpu/int8"]):
            return None
        return {
            "version": version, "audioSha256": request["audioSha256"], "asrModel": request["asrModel"],
            "computeType": compute_type, "language": words["language"], "wordCount": len(words["words"]),
            "wordsJsonPath": str(words_path), "segmentsJsonPath": str(segments_path), **hashes,
        }
    except (OSError, ValueError, KeyError, TypeError):
        return None


def transcribe_audio(
    audio_wav_path: str | Path,
    out_dir: str | Path,
    audio_sha256: str | None = None,
    model_name: str | None = None,
    language: str | None = None,
    on_progress: Callable[[int, str], None] | None = None,
) -> dict[str, Any]:
    wav = Path(audio_wav_path)
    if not wav.is_file():
        raise FileNotFoundError(f"Audio WAV not found: {wav}")
    target_dir = ensure_dir(Path(out_dir))
    wav_hash = sha256_file(wav)
    if audio_sha256 is not None and wav_hash != audio_sha256:
        raise RuntimeError("Extracted audio digest changed before transcription.")

    add_nvidia_dll_directories()
    gpu = probe_gpu_status()
    use_gpu = gpu["cudaDeviceCount"] > 0 and os.environ.get("CLIPPING_FORCE_CPU") != "1"
    chosen_model = model_name or os.environ.get("CLIPPING_ASR_MODEL") or (
        "deepdml/faster-whisper-large-v3-turbo-ct2"
        if use_gpu and (gpu["vramTotalMb"] or 0) >= 3500
        else "Systran/faster-whisper-medium"
    )

    artifacts = target_dir / "transcripts"
    request = {"version": 2, "audioSha256": wav_hash, "asrModel": chosen_model, "language": language, "useGpu": use_gpu}
    key = hashlib.sha256(json.dumps(request, sort_keys=True).encode()).hexdigest()
    cache_path = artifacts / "cache" / f"{key}.json"
    cached = _cached_artifact(cache_path, artifacts, request)
    if cached is not None:
        if on_progress:
            on_progress(100, "Loaded cached transcript")
        return {**cached, "cached": True}

    from faster_whisper import WhisperModel

    attempts = (
        [("cuda", "int8_float16"), ("cpu", "int8")]
        if use_gpu
        else [("cpu", "int8")]
    )
    last_error: Exception | None = None

    for device, compute_type in attempts:
        model = None
        try:
            if on_progress:
                on_progress(5, f"Loading Whisper ({chosen_model} on {device}/{compute_type})")
            model = WhisperModel(chosen_model, device=device, compute_type=compute_type)
            segments_iter, info = model.transcribe(
                str(wav),
                language=language,
                beam_size=3,
                vad_filter=True,
                vad_parameters={"min_silence_duration_ms": 400},
                word_timestamps=True,
                condition_on_previous_text=False,
            )
            total_sec = float(getattr(info, "duration", 0.0) or 0.0)
            detected_lang = str(getattr(info, "language", None) or language or "en")

            raw_segments: list[dict[str, Any]] = []
            last_report = 0.0
            for seg in segments_iter:
                seg_words = [
                    {
                        "word": w.word,
                        "start": float(w.start),
                        "end": float(w.end),
                        "probability": float(w.probability) if getattr(w, "probability", None) is not None else None,
                    }
                    for w in (seg.words or [])
                ]
                raw_segments.append(
                    {
                        "id": int(seg.id),
                        "startMs": int(round(float(seg.start) * 1000)),
                        "endMs": int(round(float(seg.end) * 1000)),
                        "text": seg.text.strip(),
                        "words": seg_words,
                    }
                )
                now = time.monotonic()
                if on_progress and total_sec > 0 and now - last_report >= 4.0:
                    pct = min(95, max(10, int(10 + (float(seg.end) / total_sec) * 85)))
                    on_progress(pct, f"Transcribing {int(seg.end)}s / {int(total_sec)}s")
                    last_report = now

            words = normalize_words(raw_segments)
            version = uuid4().hex
            artifact = artifacts / version
            artifact.mkdir(parents=True, exist_ok=False)
            words_path = artifact / "words.json"
            segments_path = artifact / "segments.json"
            _write_json_atomic(
                words_path,
                {
                    "audioSha256": wav_hash,
                    "asrModel": chosen_model,
                    "computeType": f"{device}/{compute_type}",
                    "language": detected_lang,
                    "durationMs": int(round(total_sec * 1000)),
                    "words": words,
                },
            )
            _write_json_atomic(
                segments_path,
                {
                    "audioSha256": wav_hash,
                    "asrModel": chosen_model,
                    "language": detected_lang,
                    "segments": [
                        {k: v for k, v in s.items() if k != "words"} for s in raw_segments
                    ],
                },
            )
            if on_progress:
                on_progress(100, f"Transcribed {len(words)} words")
            receipt = {
                "version": version,
                "audioSha256": wav_hash,
                "asrModel": chosen_model,
                "computeType": f"{device}/{compute_type}",
                "language": detected_lang,
                "wordCount": len(words),
                "wordsJsonPath": str(words_path.resolve()),
                "segmentsJsonPath": str(segments_path.resolve()),
                "wordsSha256": sha256_file(words_path),
                "segmentsSha256": sha256_file(segments_path),
            }
            _write_json_atomic(cache_path, {**receipt, "request": request})
            return {**receipt, "cached": False}
        except Exception as exc:
            last_error = exc
            if device == "cpu":
                raise
        finally:
            if model is not None:
                del model
            gc.collect()

    raise RuntimeError(f"Transcription failed: {last_error}")
