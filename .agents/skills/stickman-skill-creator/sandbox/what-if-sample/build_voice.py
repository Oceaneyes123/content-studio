#!/usr/bin/env python3
"""Step 3 (what-if-animation): Free local TTS voice-over in paragraph takes
using Windows System.Speech (offline, zero API keys), shortening pauses > 0.36s,
and emitting exact word-level timestamps in voice_words.json.
"""

import json
import subprocess
import wave
from pathlib import Path

import numpy as np

OUT_DIR = Path(__file__).resolve().parents[2] / "artifacts" / "what-if-sample"
SEG_DIR = OUT_DIR / "voice_segments"
SAMPLE_RATE = 44100
TARGET_DURATION = 60.0

# Paragraph takes (NOT sentence by sentence) + distinct character voices.
# Tight ~150 words so narration speaks naturally inside 56–58s with dramatic visual beats = 60.0s.
TAKES = [
    {
        "id": "s1_nar_a",
        "scene": 1,
        "role": "narrator",
        "voice": "Microsoft Mark",
        "rate": 0,
        "af": "equalizer=f=180:width_type=o:width=1.2:g=2.5,highpass=f=70",
        "text": "Rain hits the crosswalk. Mia's blue paper boat slips into the road.",
    },
    {
        "id": "s1_mia",
        "scene": 1,
        "role": "mia",
        "voice": "Microsoft Zira",
        "rate": 1,
        "af": "asetrate=44100*1.12,aresample=44100,atempo=0.92,highpass=f=140",
        "text": "Wait, my boat!",
    },
    {
        "id": "s1_nar_b",
        "scene": 1,
        "role": "narrator",
        "voice": "Microsoft Mark",
        "rate": 1,
        "af": "equalizer=f=180:width_type=o:width=1.2:g=2.5,highpass=f=70",
        "text": "She darts off the curb. From the right alley, a masked runner sprints straight at her. You grab the cracked amber watch.",
    },
    {
        "id": "s2_nar",
        "scene": 2,
        "role": "narrator",
        "voice": "Microsoft Mark",
        "rate": 0,
        "af": "equalizer=f=160:width_type=o:width=1.2:g=3.0,highpass=f=70",
        "text": "You click the crown. Every raindrop locks in mid-air. One strange rule. Each frozen second steals a day from her. You pull Mia back, then freeze. The runner turns toward you. He is not frozen.",
    },
    {
        "id": "s3_nar_a",
        "scene": 3,
        "role": "narrator",
        "voice": "Microsoft Mark",
        "rate": 2,
        "af": "equalizer=f=180:width_type=o:width=1.2:g=2.5,highpass=f=70",
        "text": "He charges through the still rain.",
    },
    {
        "id": "s3_rival",
        "scene": 3,
        "role": "rival",
        "voice": "Microsoft David",
        "rate": 2,
        "af": "asetrate=44100*0.86,aresample=44100,atempo=1.14,equalizer=f=220:width_type=o:width=1.0:g=3.5,highpass=f=80",
        "text": "Drop the watch!",
    },
    {
        "id": "s3_nar_b",
        "scene": 3,
        "role": "narrator",
        "voice": "Microsoft Mark",
        "rate": 1,
        "af": "equalizer=f=180:width_type=o:width=1.2:g=2.5,highpass=f=70",
        "text": "Foot, hip, shoulder, fist. It slams your jaw. Sparks explode sideways. You skid back, then swing your elbow to break his grip. The watch flies loose.",
    },
    {
        "id": "s4_nar_a",
        "scene": 4,
        "role": "narrator",
        "voice": "Microsoft Mark",
        "rate": 0,
        "af": "equalizer=f=180:width_type=o:width=1.2:g=2.5,highpass=f=70",
        "text": "You dive low and catch it above the stone. You slam the crown shut. Rain crashes down. The runner slams past into empty air. You kneel beside Mia.",
    },
    {
        "id": "s4_mia",
        "scene": 4,
        "role": "mia",
        "voice": "Microsoft Zira",
        "rate": -1,
        "af": "asetrate=44100*1.12,aresample=44100,atempo=0.90,highpass=f=140",
        "text": "Your scarf turned white.",
    },
    {
        "id": "s4_nar_b",
        "scene": 4,
        "role": "narrator",
        "voice": "Microsoft Mark",
        "rate": -1,
        "af": "equalizer=f=160:width_type=o:width=1.2:g=3.0,highpass=f=70",
        "text": "One crack remains on the dial. You never touch the crown again.",
    },
]

GAP_AFTER = {
    "s1_nar_a": 0.28,
    "s1_mia": 0.34,
    "s1_nar_b": 0.65,
    "s2_nar": 0.65,
    "s3_nar_a": 0.28,
    "s3_rival": 0.42,
    "s3_nar_b": 0.68,
    "s4_nar_a": 0.55,
    "s4_mia": 0.50,
    "s4_nar_b": 0.0,
}


def synth_sapi_batch() -> dict[str, tuple[Path, list[dict]]]:
    """Synthesize all takes locally via Windows System.Speech and record exact word start times."""
    SEG_DIR.mkdir(parents=True, exist_ok=True)
    jobs_path = SEG_DIR / "_jobs.json"
    jobs = []
    for t in TAKES:
        raw_wav = SEG_DIR / f"{t['id']}_raw.wav"
        words_json = SEG_DIR / f"{t['id']}_words.json"
        jobs.append({
            "id": t["id"],
            "voice": t["voice"],
            "rate": t["rate"],
            "text": t["text"],
            "wav": str(raw_wav),
            "words_json": str(words_json),
        })
    jobs_path.write_text(json.dumps(jobs, indent=2), encoding="utf-8")

    ps_script = f"""
Add-Type -AssemblyName System.Speech
$jobs = Get-Content -Raw -Path '{str(jobs_path).replace("'", "''")}' | ConvertFrom-Json
foreach ($job in $jobs) {{
    $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $synth.SelectVoice($job.voice)
    $synth.Rate = [int]$job.rate
    $synth.Volume = 100
    $fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo({SAMPLE_RATE}, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
    $words = New-Object System.Collections.Generic.List[object]
    $handler = [System.EventHandler[System.Speech.Synthesis.SpeakProgressEventArgs]]{{
        param($sender, $e)
        $words.Add([PSCustomObject]@{{
            word = $e.Text
            start = [math]::Round($e.AudioPosition.TotalSeconds, 4)
        }})
    }}
    $synth.add_SpeakProgress($handler)
    $synth.SetOutputToWaveFile($job.wav, $fmt)
    $synth.Speak($job.text)
    $synth.SetOutputToNull()
    $synth.Dispose()
    $words | ConvertTo-Json -Compress | Set-Content -Encoding UTF8 -Path $job.words_json
}}
"""
    subprocess.run(["pwsh", "-NoProfile", "-Command", ps_script], check=True)

    results = {}
    for t in TAKES:
        raw_wav = SEG_DIR / f"{t['id']}_raw.wav"
        fx_wav = SEG_DIR / f"{t['id']}.wav"
        words_raw = json.loads((SEG_DIR / f"{t['id']}_words.json").read_text(encoding="utf-8-sig"))
        if isinstance(words_raw, dict):
            words_raw = [words_raw]

        # Measure raw duration before pitch/tempo shaping
        with wave.open(str(raw_wav), "rb") as wf:
            raw_dur = wf.getnframes() / wf.getframerate()

        # Apply subtle character EQ/pitch shaping
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(raw_wav),
                "-af", t["af"],
                "-ac", "1", "-ar", str(SAMPLE_RATE),
                "-sample_fmt", "s16",
                str(fx_wav),
            ],
            check=True,
        )
        with wave.open(str(fx_wav), "rb") as wf:
            fx_dur = wf.getnframes() / wf.getframerate()

        scale = (fx_dur / raw_dur) if raw_dur > 0 else 1.0
        words = []
        for idx, w in enumerate(words_raw):
            st = float(w["start"]) * scale
            if idx + 1 < len(words_raw):
                en = float(words_raw[idx + 1]["start"]) * scale
            else:
                en = min(fx_dur, st + 0.35)
            words.append({
                "word": w["word"],
                "start": round(st, 4),
                "end": round(max(st + 0.05, en), 4),
            })
        results[t["id"]] = (fx_wav, words)
    return results


def read_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        data = wf.readframes(wf.getnframes())
    return np.frombuffer(data, dtype=np.int16).astype(np.float32) / 32768.0


def trim_pauses(samples: np.ndarray, words: list[dict], max_pause: float = 0.36, edge_pad: float = 0.05):
    """Shorten pauses longer than max_pause (per what-if-animation Step 3) and remap word timings."""
    thresh = 0.010
    win = int(0.015 * SAMPLE_RATE)
    env = np.convolve(np.abs(samples), np.ones(win) / win, mode="same")
    active = np.where(env > thresh)[0]
    if len(active) == 0:
        return samples, words

    start_idx = max(0, int(active[0]) - int(edge_pad * SAMPLE_RATE))
    end_idx = min(len(samples), int(active[-1]) + int(edge_pad * SAMPLE_RATE))
    silent = env <= thresh
    max_sil_samples = int(max_pause * SAMPLE_RATE)
    half_keep = max_sil_samples // 2

    chunks = []
    time_map = []
    cursor_new = 0
    i = start_idx
    while i < end_idx:
        if not silent[i]:
            j = i
            while j < end_idx and not silent[j]:
                j += 1
            chunks.append(samples[i:j])
            time_map.append((i / SAMPLE_RATE, j / SAMPLE_RATE, cursor_new / SAMPLE_RATE))
            cursor_new += (j - i)
            i = j
        else:
            j = i
            while j < end_idx and silent[j]:
                j += 1
            run = j - i
            if run <= max_sil_samples:
                chunks.append(samples[i:j])
                time_map.append((i / SAMPLE_RATE, j / SAMPLE_RATE, cursor_new / SAMPLE_RATE))
                cursor_new += run
            else:
                kept = np.concatenate([samples[i:i + half_keep], samples[j - half_keep:j]])
                chunks.append(kept)
                time_map.append((i / SAMPLE_RATE, (i + half_keep) / SAMPLE_RATE, cursor_new / SAMPLE_RATE))
                time_map.append(((j - half_keep) / SAMPLE_RATE, j / SAMPLE_RATE, (cursor_new + half_keep) / SAMPLE_RATE))
                cursor_new += len(kept)
            i = j

    def remap_t(orig_t: float) -> float:
        orig_t = max(start_idx / SAMPLE_RATE, min(end_idx / SAMPLE_RATE, orig_t))
        best = 0.0
        for s0, s1, n0 in time_map:
            if s0 <= orig_t <= s1:
                return n0 + min(orig_t - s0, s1 - s0)
            if orig_t > s1:
                best = n0 + (s1 - s0)
        return best

    out_samples = np.concatenate(chunks) if chunks else samples[start_idx:end_idx]
    out_dur = len(out_samples) / SAMPLE_RATE
    new_words = []
    for w in words:
        ns = min(out_dur, max(0.0, remap_t(w["start"])))
        ne = min(out_dur, max(ns + 0.04, remap_t(w["end"])))
        new_words.append({"word": w["word"], "start": round(ns, 4), "end": round(ne, 4)})
    return out_samples, new_words


def write_wav(path: Path, samples: np.ndarray) -> None:
    clipped = np.clip(samples, -0.99, 0.99)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm.tobytes())


def main():
    synth_results = synth_sapi_batch()

    lead_in = 0.55
    assembled = [np.zeros(int(lead_in * SAMPLE_RATE), dtype=np.float32)]
    cursor_s = lead_in
    all_words = []
    take_spans = []

    for take in TAKES:
        wav_path, raw_words = synth_results[take["id"]]
        raw_audio = read_wav(wav_path)
        trimmed, words = trim_pauses(raw_audio, raw_words, max_pause=0.36)
        dur = len(trimmed) / SAMPLE_RATE

        peak = float(np.max(np.abs(trimmed))) or 1.0
        target_peak = 0.88 if take["role"] == "narrator" else 0.94
        trimmed = trimmed * (target_peak / peak)

        assembled.append(trimmed)
        take_start = cursor_s
        take_end = cursor_s + dur
        take_spans.append({
            "id": take["id"],
            "scene": take["scene"],
            "role": take["role"],
            "text": take["text"],
            "start": round(take_start, 3),
            "end": round(take_end, 3),
            "duration": round(dur, 3),
        })
        for w in words:
            all_words.append({
                "word": w["word"],
                "role": take["role"],
                "scene": take["scene"],
                "take_id": take["id"],
                "start": round(take_start + w["start"], 4),
                "end": round(take_start + w["end"], 4),
            })

        gap = GAP_AFTER.get(take["id"], 0.2)
        assembled.append(np.zeros(int(gap * SAMPLE_RATE), dtype=np.float32))
        cursor_s = take_end + gap
        print(f"{take['id']:10s} | {take_start:5.2f}s -> {take_end:5.2f}s ({dur:4.2f}s) | {len(words)} words")

    voice_full = np.concatenate(assembled)
    raw_total_s = len(voice_full) / SAMPLE_RATE
    print(f"Raw assembled voice duration: {raw_total_s:.2f}s")

    # Fit cleanly inside 58.2s so the final beat breathes out to exact 60.0s!
    if raw_total_s > TARGET_DURATION - 1.5:
        ratio = raw_total_s / (TARGET_DURATION - 2.0)
        tmp_raw = OUT_DIR / "_voice_raw.wav"
        tmp_fit = OUT_DIR / "_voice_fit.wav"
        write_wav(tmp_raw, voice_full)
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(tmp_raw), "-af", f"atempo={ratio:.4f}", str(tmp_fit)],
            check=True,
        )
        voice_full = read_wav(tmp_fit)
        tmp_raw.unlink(missing_ok=True)
        tmp_fit.unlink(missing_ok=True)
        for sp in take_spans:
            sp["start"] = round(sp["start"] / ratio, 3)
            sp["end"] = round(sp["end"] / ratio, 3)
            sp["duration"] = round(sp["end"] - sp["start"], 3)
        for w in all_words:
            w["start"] = round(w["start"] / ratio, 4)
            w["end"] = round(w["end"] / ratio, 4)
        print(f"Applied gentle atempo={ratio:.3f} -> {len(voice_full)/SAMPLE_RATE:.2f}s")

    target_samples = int(TARGET_DURATION * SAMPLE_RATE)
    if len(voice_full) < target_samples:
        voice_full = np.pad(voice_full, (0, target_samples - len(voice_full)))
    else:
        voice_full = voice_full[:target_samples]

    out_wav = OUT_DIR / "voice_trimmed.wav"
    write_wav(out_wav, voice_full)

    scene_ranges = {}
    for sc in (1, 2, 3, 4):
        spans = [s for s in take_spans if s["scene"] == sc]
        scene_ranges[str(sc)] = {
            "start": spans[0]["start"],
            "end": spans[-1]["end"],
        }

    meta = {
        "duration": TARGET_DURATION,
        "spoken_end": round(max(s["end"] for s in take_spans), 3),
        "sample_rate": SAMPLE_RATE,
        "word_count": len(all_words),
        "scene_ranges": scene_ranges,
        "takes": take_spans,
        "words": all_words,
    }
    out_json = OUT_DIR / "voice_words.json"
    out_json.write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(f"Wrote {out_wav} ({TARGET_DURATION:.1f}s) and {out_json} ({len(all_words)} words)")


if __name__ == "__main__":
    main()
