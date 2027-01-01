"""CPU-only narration seam QA. Scores prioritize listening, not approval."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import tempfile

import numpy as np
from scipy import signal

WINDOW_SECONDS = 2.0
THRESHOLDS = {
    "level_jump_db": 6.0, "pitch_jump_semitones": 5.0,
    "pause_seconds": 0.85, "pace_ratio": 1.45,
    "sample_step": 0.12, "sample_step_ratio": 4.0,
    "edge_level_db": -24.0, "spectral_shape_distance": 0.35,
}


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def qa_dir(audio):
    return audio.with_name(audio.stem + "-join-qa")


def atomic_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent,
                                         delete=False) as stream:
            tmp = Path(stream.name)
            json.dump(data, stream, indent=2, ensure_ascii=False, allow_nan=False)
            stream.write("\n")
        os.replace(tmp, path)
    finally:
        if tmp is not None:
            tmp.unlink(missing_ok=True)


def layout(lengths, sr, gap_ms, crossfade_ms):
    """Same sample rounding and overlap cap used by stitch_batches."""
    if not lengths or any(n <= 0 for n in lengths) or sr <= 0:
        raise ValueError("Empty or invalid narration batch")
    if not all(math.isfinite(n) and n >= 0 for n in (gap_ms, crossfade_ms)):
        raise ValueError("Gap and crossfade must be finite and nonnegative")
    gap = round(sr * gap_ms / 1000)
    fade = round(sr * crossfade_ms / 1000)
    result, end = [], 0
    for i, n in enumerate(lengths):
        start = 0 if not i else end + gap if gap_ms > 0 else end - min(fade, end, n)
        end = start + n
        result.append((start, end))
    return result


def write_receipt(audio, sr, lengths, word_counts, gap_ms, crossfade_ms):
    if len(lengths) != len(word_counts):
        raise ValueError("Batch word counts do not match audio layout")
    rows = [{"index": i, "start_sample": start, "end_sample": end, "word_count": count}
            for i, ((start, end), count) in enumerate(
                zip(layout(lengths, sr, gap_ms, crossfade_ms), word_counts, strict=True), 1)]
    receipt = {"schema_version": 1, "audio_sha256": digest(audio), "sample_rate": sr,
               "gap_ms": gap_ms, "crossfade_ms": crossfade_ms, "batches": rows}
    path = qa_dir(audio) / "stitch.json"
    atomic_json(path, receipt)
    return path


def rms_db(x):
    return float(20 * np.log10(max(float(np.sqrt(np.mean(x * x))) if len(x) else 0, 1e-6)))


def frames(x, size, hop):
    return [x[i:i + size] for i in range(0, len(x) - size + 1, hop)]


def features(x, sr, reverse=False):
    """Short-term voiced pitch and active-energy/spectrum proxies."""
    if len(x) == 0:
        return {"level_db": None, "pitch_hz": None, "quiet_edge_s": 0.0, "spectrum": None}
    # Measure strongest channel instead of cancelling out-of-phase stereo.
    mono = x[:, np.argmax(np.mean(x * x, axis=0))]
    if reverse:
        mono = mono[::-1]
    factor = math.gcd(sr, 8000)
    mono = signal.resample_poly(mono, 8000 // factor, sr // factor)
    ff = frames(mono, 240, 160)
    levels = [rms_db(f) for f in ff]
    # Relative gate avoids calling a quieter but audible voice silence.
    gate = max(-55, max(levels, default=-120) - 32)
    # A click or single breath frame is not sustained active speech.
    active = []
    run = []
    for i, db in enumerate(levels + [-120]):
        if db > gate:
            run.append(i)
        else:
            if len(run) >= 3:
                active.extend(run)
            run = []
    if not active:
        return {"level_db": None, "pitch_hz": None,
                "quiet_edge_s": len(mono) / 8000, "spectrum": None}
    chosen = active[:40]
    pitches, spectra = [], []
    for i in chosen:
        f = ff[i] - np.mean(ff[i])
        ac = signal.correlate(f, f, mode="full", method="fft")[len(f)-1:]
        if ac[0] > 1e-9:
            peaks, _ = signal.find_peaks(ac)
            peaks = peaks[(peaks >= 18) & (peaks <= 120)]
            if len(peaks):
                best = peaks[np.argmax(ac[peaks])]
                # Raw correlation penalizes long delays; confidence gate avoids noise.
                if ac[best] / ac[0] >= 0.45:
                    pitches.append(8000 / best)
        power = np.abs(np.fft.rfft(f * np.hanning(len(f)))) ** 2
        bands = np.array([power[a:b].sum() for a, b in ((3, 9), (9, 18), (18, 36), (36, 72), (72, 121))])
        if bands.sum() > 0:
            spectra.append(bands / bands.sum())
    return {"level_db": float(np.median([levels[i] for i in chosen])),
            "pitch_hz": float(np.median(pitches)) if len(pitches) >= 5 else None,
            "quiet_edge_s": active[0] * 0.02,
            "spectrum": np.mean(spectra, axis=0).tolist() if spectra else None}


def validate_receipt(receipt, sr, n, sha):
    if (receipt.get("schema_version") != 1 or receipt.get("audio_sha256") != sha
            or receipt.get("sample_rate") != sr):
        raise ValueError("Stitch receipt does not identify this exact narration WAV")
    rows = receipt["batches"]
    if not isinstance(rows, list) or not rows:
        raise ValueError("No batch layout in stitch receipt")
    for i, row in enumerate(rows, 1):
        a, b, count = row["start_sample"], row["end_sample"], row["word_count"]
        if (row["index"] != i or type(a) is not int or type(b) is not int
                or not 0 <= a < b <= n or type(count) is not int or count < 0):
            raise ValueError("Invalid batch interval or word count")
    positions = layout([r["end_sample"] - r["start_sample"] for r in rows], sr,
                       receipt["gap_ms"], receipt["crossfade_ms"])
    if positions != [(r["start_sample"], r["end_sample"]) for r in rows] or positions[-1][1] != n:
        raise ValueError("Stitch layout does not match final WAV length")
    return rows


def add_flag(flags, code, value, unit, points):
    flags.append({"code": code, "value": round(float(value), 3), "unit": unit, "points": points})


def inspect_join(audio, sr, left, right):
    a, b = left["end_sample"], right["start_sample"]
    lo, hi = min(a, b), max(a, b)
    pre = audio[max(left["start_sample"], lo - int(sr * WINDOW_SECONDS)):lo]
    post = audio[hi:min(right["end_sample"], hi + int(sr * WINDOW_SECONDS))]
    f1, f2 = features(pre, sr, reverse=True), features(post, sr)
    flags, metrics = [], {"left": f1, "right": f2}
    for side, f in (("left", f1), ("right", f2)):
        if f["level_db"] is None:
            add_flag(flags, f"{side}_no_active_audio", f["quiet_edge_s"], "s", 40)
    if f1["level_db"] is not None and f2["level_db"] is not None:
        level = abs(f1["level_db"] - f2["level_db"])
        metrics["level_jump_db"] = level
        if level >= THRESHOLDS["level_jump_db"]:
            add_flag(flags, "level_jump", level, "dB", 30)
    if f1["pitch_hz"] and f2["pitch_hz"]:
        pitch = abs(12 * math.log2(f1["pitch_hz"] / f2["pitch_hz"]))
        metrics["pitch_jump_semitones"] = pitch
        if pitch >= THRESHOLDS["pitch_jump_semitones"]:
            add_flag(flags, "pitch_jump", pitch, "semitones", 25)
    if f1["spectrum"] and f2["spectrum"]:
        distance = float(np.abs(np.array(f1["spectrum"]) - f2["spectrum"]).sum() / 2)
        metrics["spectral_shape_distance"] = distance
        if distance >= THRESHOLDS["spectral_shape_distance"]:
            add_flag(flags, "spectral_change", distance, "distance", 15)
    # For a crossfade inspect quieter regions on either side, but do not
    # interpret overlap as silence or claim an exact acoustic pause.
    if b >= a:
        pause = (b - a) / sr + f1["quiet_edge_s"] + f2["quiet_edge_s"]
        metrics["pause_estimate_s"] = pause
        if pause >= THRESHOLDS["pause_seconds"]:
            add_flag(flags, "long_pause", pause, "s", 25)
    rates = [r["word_count"] * 60 * sr / (r["end_sample"] - r["start_sample"])
             for r in (left, right)]
    metrics["batch_expected_wpm"] = rates
    # Very short or tiny-text batches are too volatile for a reliable comparison.
    if min(left["word_count"], right["word_count"]) >= 8 and min(rates) > 0:
        ratio = max(rates) / min(rates)
        if ratio >= THRESHOLDS["pace_ratio"]:
            add_flag(flags, "pace_change", ratio, "ratio", 15)
    around = audio[max(0, lo - round(sr * .015)):min(len(audio), hi + round(sr * .015))]
    # Scan around seams, not across an arbitrary whole silent gap.
    jumps = []
    for boundary in {a, b}:
        local = audio[max(0, boundary-round(sr*.015)):min(len(audio), boundary+round(sr*.015))]
        if len(local) > 1:
            jumps.append(float(np.max(np.abs(np.diff(local, axis=0)))))
    step = max(jumps, default=0)
    context = np.concatenate([np.abs(np.diff(x, axis=0)).ravel() for x in (pre, post)])
    baseline = float(np.quantile(context, .95)) if len(context) else 0
    metrics["seam_sample_step"] = step
    if step >= max(THRESHOLDS["sample_step"], baseline * THRESHOLDS["sample_step_ratio"]):
        add_flag(flags, "possible_click", step, "amplitude", 40)
    # A loud edge without a quiet gap is an audition hint; speech may
    # intentionally continue through a crossfade.
    if b >= a and len(pre) and len(post):
        edge_size = max(1, round(sr * .03))
        edge = max(rms_db(pre[-edge_size:]), rms_db(post[:edge_size]))
        if edge > THRESHOLDS["edge_level_db"]:
            add_flag(flags, "possible_abrupt_speech_edge", edge, "dBFS", 15)
    if len(around) and np.max(np.abs(around)) >= .999:
        add_flag(flags, "near_full_scale_at_join", np.max(np.abs(around)), "amplitude", 20)
    return {"left_batch": left["index"], "right_batch": right["index"],
            "start_sample": lo, "end_sample": hi, "join_seconds": (lo + hi) / (2 * sr),
            "metrics": metrics, "flags": flags}


def timing_flags(timing, sha, joins, sr, duration):
    if timing.get("audio_sha256") != sha or not math.isclose(timing["duration_seconds"], duration, abs_tol=.03):
        raise ValueError("Alignment timing is stale or belongs to another WAV")
    words = timing["words"]
    for mismatch in timing["mismatches"]:
        a, b = mismatch["asr_range"]
        if not 0 <= a <= b <= len(words):
            raise ValueError("Invalid ASR mismatch range")
        if not words:
            continue
        start = words[a]["start"] if a < len(words) else words[-1]["end"]
        end = words[b-1]["end"] if b > a else start
        if b == a and a > 0:
            start = words[a-1]["end"]
        if not (math.isfinite(start) and math.isfinite(end) and 0 <= min(start, end) <= max(start, end) <= duration + .03):
            raise ValueError("Invalid ASR mismatch timestamp")
        for join in joins:
            lo, hi = join["start_sample"]/sr-WINDOW_SECONDS, join["end_sample"]/sr+WINDOW_SECONDS
            if max(start, end) >= lo and min(start, end) <= hi:
                kind = "possible_extra_words" if not mismatch["script"] else "possible_missing_words" if not mismatch["asr"] else "possible_word_mismatch"
                add_flag(join["flags"], kind, max(len(mismatch["asr"]), len(mismatch["script"])), "words", 30)


def scan(audio_path, receipt_path=None, timing_path=None):
    from voice.colab.render_narration_colab import read_wav_float32, write_wav_atomic

    audio_path = Path(audio_path)
    out = qa_dir(audio_path)
    receipt_path = Path(receipt_path) if receipt_path else out / "stitch.json"
    report_path, reel_path = out / "report.json", out / "review.wav"
    inputs = {p.resolve() for p in (audio_path, receipt_path, timing_path) if p is not None}
    if inputs.intersection({report_path.resolve(), reel_path.resolve()}):
        raise ValueError("QA output would overwrite an input")
    sha = digest(audio_path)
    audio, sr = read_wav_float32(audio_path)
    if not len(audio) or not np.isfinite(audio).all():
        raise ValueError("Master WAV is empty or has non-finite samples")
    receipt_bytes = receipt_path.read_bytes()
    receipt = json.loads(receipt_bytes.decode("utf-8-sig"))
    rows = validate_receipt(receipt, sr, len(audio), sha)
    joins = [inspect_join(audio, sr, left, right) for left, right in zip(rows, rows[1:])]
    timing_sha = None
    if timing_path:
        timing_bytes = timing_path.read_bytes()
        timing_flags(json.loads(timing_bytes.decode("utf-8-sig")), sha, joins, sr, len(audio)/sr)
        timing_sha = hashlib.sha256(timing_bytes).hexdigest()
    pieces, cursor, clips = [], 0, []
    for join in joins:
        join["score"] = min(100, sum(f["points"] for f in join["flags"]))
        join["status"] = "review" if join["flags"] else "no_flags"
        if not join["flags"]:
            continue
        start = max(0, join["start_sample"] - round(sr * WINDOW_SECONDS))
        end = min(len(audio), join["end_sample"] + round(sr * WINDOW_SECONDS))
        if pieces:
            gap = np.zeros((round(sr * .4), audio.shape[1]), dtype=np.float32)
            pieces.append(gap)
            cursor += len(gap)
        pieces.append(audio[start:end])
        clips.append({"left_batch": join["left_batch"], "right_batch": join["right_batch"],
                      "source_start_s": start/sr, "source_end_s": end/sr,
                      "reel_start_s": cursor/sr, "reel_end_s": (cursor+end-start)/sr})
        cursor += end-start
    if digest(audio_path) != sha or receipt_path.read_bytes() != receipt_bytes:
        raise ValueError("Master WAV or stitch receipt changed during QA")
    out.mkdir(parents=True, exist_ok=True)
    # Publish report last; never leave old report pointing to a replaced reel.
    report_path.unlink(missing_ok=True)
    reel_path.unlink(missing_ok=True)
    if pieces:
        write_wav_atomic(reel_path, np.concatenate(pieces), sr, bits=32)
    report = {"schema_version": 1, "audio_sha256": sha, "timing_sha256": timing_sha,
              "receipt_sha256": hashlib.sha256(receipt_bytes).hexdigest(), "sample_rate": sr,
              "status": "review" if clips else "no_flags" if joins else "no_joins",
              "join_count": len(joins), "flagged_count": len(clips), "thresholds": THRESHOLDS,
              "asr_status": "alignment_mismatches_checked" if timing_path else "not_checked",
              "reel": "review.wav" if pieces else None,
              "reel_sha256": digest(reel_path) if pieces else None,
              "reel_clips": clips, "joins": joins,
              "disclaimer": "Heuristic triage only; no flags does not establish natural speech or approval."}
    atomic_json(report_path, report)
    return report


def receipt_for_existing(audio_path, manifest_path, gap_ms, crossfade_ms, bits):
    """Recover old takes only when restitching reproduces the exact decoded master."""
    from voice.colab.render_narration_colab import read_wav_float32, stitch_batches

    if not all(math.isfinite(n) and n >= 0 for n in (gap_ms, crossfade_ms)):
        raise ValueError("Gap and crossfade must be finite and nonnegative")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8-sig"))
    rows = manifest["batches"]
    if not rows:
        raise ValueError("Empty batch manifest")
    paths, counts = [], []
    for i, row in enumerate(rows, 1):
        if row["index"] != i or row["filename"] != f"batch_{i:03d}.wav":
            raise ValueError("Manifest batches must be consecutive runner batch files")
        paths.append(manifest_path.parent / row["filename"])
        count = row["word_count"]
        if type(count) is not int or count < 0:
            raise ValueError("Invalid manifest word count")
        counts.append(count)
    sha = digest(audio_path)
    master, sr = read_wav_float32(audio_path)
    lengths = []
    with tempfile.TemporaryDirectory() as tmp:
        reconstructed = Path(tmp) / "master.wav"
        stitch_batches(paths, reconstructed, target_sr=sr, target_channels=master.shape[1],
                       gap_ms=gap_ms, crossfade_ms=crossfade_ms, wav_bits=bits,
                       batch_lengths=lengths)
        check, _ = read_wav_float32(reconstructed)
        if check.shape != master.shape or not np.array_equal(check, master) or digest(audio_path) != sha:
            raise ValueError("Old master cannot be exactly reproduced. Check stitch options or use a newly stitched take; no guessed join timestamps.")
    return write_receipt(audio_path, sr, lengths, counts, gap_ms, crossfade_ms)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audio", type=Path)
    parser.add_argument("--receipt", type=Path, help="Override the default stitch receipt")
    parser.add_argument("--timing", type=Path, help="Optional exact-master alignment timing.json")
    parser.add_argument("--legacy-manifest", type=Path, help="Recover an old unprocessed master from its batch manifest")
    parser.add_argument("--gap-ms", type=float, help="Original gap for legacy recovery")
    parser.add_argument("--crossfade-ms", type=float, default=25.0)
    parser.add_argument("--wav-bits", type=int, choices=(16, 24, 32), default=16)
    args = parser.parse_args()
    if args.legacy_manifest and (args.gap_ms is None or args.receipt):
        parser.error("Legacy recovery requires --gap-ms and cannot be combined with --receipt")
    if args.gap_ms is not None and not args.legacy_manifest:
        parser.error("--gap-ms applies only to legacy recovery")
    try:
        receipt = args.receipt
        if args.legacy_manifest:
            receipt = receipt_for_existing(args.audio, args.legacy_manifest, args.gap_ms,
                                           args.crossfade_ms, args.wav_bits)
        report = scan(args.audio, receipt, args.timing)
    except (OSError, ValueError, KeyError, TypeError) as exc:
        parser.exit(1, f"Narration join QA failed: {exc}\n")
    print(f"Narration join QA: {report['flagged_count']}/{report['join_count']} flagged; "
          f"{report['asr_status']}; {qa_dir(args.audio) / 'report.json'}")


if __name__ == "__main__":
    main()
