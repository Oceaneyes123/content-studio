"""SHA-256 cached Faster Whisper transcription tuned for 4 GB VRAM GPUs with CPU fallback."""

from __future__ import annotations

import gc
import json
import os
import time
from pathlib import Path
from typing import Any, Callable

from .config import add_nvidia_dll_directories, ensure_dir, probe_gpu_status
from .ingest import sha256_file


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


def load_cached_transcript(
    words_path: Path,
    audio_sha256: str,
    model_name: str,
) -> dict[str, Any] | None:
    if not words_path.is_file():
        return None
    try:
        payload = json.loads(words_path.read_text(encoding="utf-8"))
        if payload.get("audioSha256") == audio_sha256 and payload.get("asrModel") == model_name:
            return payload
    except Exception:
        return None
    return None


def _write_json_atomic(path: Path, payload: dict[str, Any]) -> None:
    ensure_dir(path.parent)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)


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
    words_path = target_dir / "words.json"
    segments_path = target_dir / "segments.json"
    wav_hash = audio_sha256 or sha256_file(wav)

    add_nvidia_dll_directories()
    gpu = probe_gpu_status()
    use_gpu = gpu["cudaDeviceCount"] > 0 and os.environ.get("CLIPPING_FORCE_CPU") != "1"
    chosen_model = model_name or os.environ.get("CLIPPING_ASR_MODEL") or (
        "deepdml/faster-whisper-large-v3-turbo-ct2"
        if use_gpu and (gpu["vramTotalMb"] or 0) >= 3500
        else "Systran/faster-whisper-medium"
    )

    cached = load_cached_transcript(words_path, wav_hash, chosen_model)
    if cached is not None:
        if on_progress:
            on_progress(100, "Loaded cached transcript")
        return {
            "audioSha256": wav_hash,
            "asrModel": cached["asrModel"],
            "computeType": cached.get("computeType", "cached"),
            "language": cached.get("language", "en"),
            "wordCount": len(cached.get("words", [])),
            "wordsJsonPath": str(words_path.resolve()),
            "segmentsJsonPath": str(segments_path.resolve()),
            "cached": True,
        }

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
            return {
                "audioSha256": wav_hash,
                "asrModel": chosen_model,
                "computeType": f"{device}/{compute_type}",
                "language": detected_lang,
                "wordCount": len(words),
                "wordsJsonPath": str(words_path.resolve()),
                "segmentsJsonPath": str(segments_path.resolve()),
                "cached": False,
            }
        except Exception as exc:
            last_error = exc
            if device == "cpu":
                raise
        finally:
            if model is not None:
                del model
            gc.collect()

    raise RuntimeError(f"Transcription failed: {last_error}")
