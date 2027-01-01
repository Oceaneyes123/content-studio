"""Generate draft SRT and word timing JSON from a final narration WAV."""

from __future__ import annotations

import argparse
from difflib import SequenceMatcher
import hashlib
import json
from pathlib import Path
import tempfile
import textwrap
import unicodedata
import wave

from skills.scriptwriting.script_text import parse_script_text


def sha256(path: Path) -> str:
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as audio:
        frames = audio.getnframes()
        if frames:
            audio.setpos(frames - 1)
        if len(audio.readframes(1)) != audio.getsampwidth() * audio.getnchannels():
            raise ValueError("WAV is empty or incomplete")
        return frames / audio.getframerate()


def transcribe(path: Path, language: str, model_id: str, local_only: bool) -> list[dict]:
    from faster_whisper import WhisperModel

    model = WhisperModel(model_id, device="cpu", compute_type="int8", local_files_only=local_only)
    segments, _ = model.transcribe(str(path), language=language, word_timestamps=True,
                                   condition_on_previous_text=False)
    return [
        {
            "text": segment.text,
            "start": segment.start,
            "end": segment.end,
            "words": [
                {"word": word.word, "start": word.start, "end": word.end, "probability": word.probability}
                for word in (segment.words or [])
            ],
        }
        for segment in segments
    ]


def word_key(text: str) -> str:
    return "".join(char for char in unicodedata.normalize("NFKD", text.casefold()) if char.isalnum())


def build_timing(script: str, segments: list[dict], duration: float) -> dict:
    words, boundaries, issues = [], set(), []
    prev_start, prev_end = 0, 0
    for segment in segments:
        first = len(words)
        for raw in segment["words"]:
            text = raw["word"].strip()
            if not word_key(text):
                continue
            start, end = float(raw["start"]), float(raw["end"])
            if not 0 <= start <= end <= duration + 0.03 or start < prev_start:
                raise ValueError(f"Invalid timestamp for word {len(words) + 1} ({text!r}): {start} to {end}")
            start, end = min(start, duration), min(end, duration)
            if start == end or start < prev_end:
                issues.append(len(words))
            words.append({"word": text, "start": start, "end": end})
            prev_start, prev_end = start, max(prev_end, end)
        if first < len(words):
            boundaries.add(len(words))
        elif segment.get("text", "").strip():
            raise ValueError(f"ASR segment has text without word timestamps: {segment['text']!r}")
    if not words:
        raise ValueError("ASR returned no words with timestamps")

    approved = [word for word in script.split() if word_key(word)]
    if not approved:
        raise ValueError("Script contains no spoken words")
    observed = [word["word"] for word in words]
    matcher = SequenceMatcher(None, list(map(word_key, observed)), list(map(word_key, approved)), autojunk=False)
    mismatches = []
    for op, a, b, x, y in matcher.get_opcodes():
        if op == "equal":
            for word, text in zip(words[a:b], approved[x:y], strict=True):
                word["word"] = text
        else:
            mismatches.append({"asr_range": [a, b], "script_range": [x, y], "asr": observed[a:b], "script": approved[x:y]})

    cues, first = [], 0
    for last in range(1, len(words) + 1):
        phrase = " ".join(word["word"] for word in words[first:last])
        if last not in boundaries and len(phrase) + len(words[last]["word"]) < 84:
            continue
        start = max(words[first]["start"], cues[-1]["end"] if cues else 0)
        end = max(word["end"] for word in words[first:last])
        if round(end * 1000) <= round(start * 1000):
            if not cues:
                continue
            cues[-1]["text"] += f" {phrase}"
            cues[-1]["word_end"] = last
        else:
            cues.append({"text": phrase, "start": start, "end": end, "word_start": first, "word_end": last})
        first = last
    if not cues:
        raise ValueError("ASR returned no positive-duration caption cues")
    return {"words": words, "segments": cues, "mismatches": mismatches, "word_timing_issues": issues}


def srt_timestamp(seconds: float) -> str:
    hours, remainder = divmod(round(seconds * 1000), 3_600_000)
    minutes, remainder = divmod(remainder, 60_000)
    seconds, millis = divmod(remainder, 1000)
    return f"{hours:02d}:{minutes:02d}:{seconds:02d},{millis:03d}"


def to_srt(cues: list[dict]) -> str:
    blocks = []
    for index, cue in enumerate(cues, 1):
        caption = textwrap.fill(cue["text"], 42, break_long_words=False, break_on_hyphens=False)
        blocks.append(f"{index}\n{srt_timestamp(cue['start'])} --> {srt_timestamp(cue['end'])}\n{caption}")
    return "\n\n".join(blocks) + "\n\n"


def write_output(path: Path, text: str) -> None:
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        temp.write(text.encode("utf-8"))
        temp_path = Path(temp.name)
    try:
        temp_path.replace(path)
    finally:
        temp_path.unlink(missing_ok=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--script", required=True, type=Path)
    parser.add_argument("--audio", required=True, type=Path, help="Final PCM narration WAV")
    parser.add_argument("--language", required=True, help="Whisper language code, e.g. en or tl")
    parser.add_argument("--out", type=Path, help="Output directory (defaults to the WAV directory)")
    parser.add_argument("--model", default="small", help="Multilingual faster-whisper model name or local path")
    parser.add_argument("--local-files-only", action="store_true", help="Use a cached ASR model without downloading")
    parser.add_argument("--asr-json", type=Path, help="Reuse a word timestamp cache for this exact WAV")
    parser.add_argument("--raw-text", action="store_true", help="Use the script as supplied, including Markdown")
    args = parser.parse_args()

    out = args.out or args.audio.parent
    outputs = (out / "timing.json", out / "timing.srt")
    if not args.asr_json:
        outputs += (out / "asr_raw.json",)
    inputs = {path.resolve() for path in (args.script, args.audio, args.asr_json) if path is not None}
    if inputs.intersection(path.resolve() for path in outputs):
        parser.error("Choose an output directory whose timing files are distinct from the inputs")

    try:
        script_bytes = args.script.read_bytes()
        script = parse_script_text(script_bytes.decode("utf-8-sig"), raw_text=args.raw_text)
        if not script:
            raise ValueError(f"No narration text in {args.script}")
        digest = sha256(args.audio)
        duration = wav_duration(args.audio)
        if args.asr_json:
            raw = json.loads(args.asr_json.read_text(encoding="utf-8-sig"))
            if raw["sourceSha256"] != digest:
                raise ValueError("ASR cache was generated for a different WAV")
            if raw.get("language", args.language) != args.language:
                raise ValueError("ASR cache language differs from --language")
        else:
            segments = transcribe(args.audio, args.language, args.model, args.local_files_only)
            raw = {"sourceSha256": digest, "language": args.language, "duration": duration, "segments": segments}
        content = build_timing(script, raw["segments"], duration)
        if sha256(args.audio) != digest or args.script.read_bytes() != script_bytes:
            raise ValueError("WAV or script changed during alignment. Run again using the final inputs.")
        timing = {
            "schema_version": 1,
            "audio_sha256": digest,
            "script_sha256": hashlib.sha256(script_bytes).hexdigest(),
            "language": args.language,
            "duration_seconds": duration,
            **content,
        }
        out.mkdir(parents=True, exist_ok=True)
        write_output(outputs[0], json.dumps(timing, ensure_ascii=False, indent=2) + "\n")
        write_output(outputs[1], to_srt(content["segments"]))
        if not args.asr_json:
            write_output(outputs[2], json.dumps(raw, ensure_ascii=False, indent=2) + "\n")
    except (OSError, ValueError, KeyError, TypeError, wave.Error, EOFError, ImportError) as exc:
        parser.exit(1, f"Alignment failed: {exc}\n")

    print(f"Draft timing: {len(content['words'])} words, {len(content['segments'])} cues, "
          f"{len(content['mismatches'])} script mismatch spans, {len(content['word_timing_issues'])} timing issues")
    # Enrich an existing automatic join scan with script mismatch locations.
    # A standalone aligner still works without the optional voice dependencies.
    qa_root = args.audio.with_name(args.audio.stem + "-join-qa")
    if (qa_root / "stitch.json").is_file() and (qa_root / "report.json").is_file():
        try:
            from voice.join_qa import scan
            qa = scan(args.audio, timing_path=outputs[0])
            print(f"Narration join QA: {qa['flagged_count']}/{qa['join_count']} flagged including alignment mismatches")
        except (OSError, ValueError, KeyError, TypeError, ImportError) as exc:
            print(f"Warning: timing saved, but join QA was not refreshed: {exc}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
