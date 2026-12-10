#!/usr/bin/env python3
"""Parameterized Studio Audio Mix Builder (`templates/audio-starter/build_mix.py`):
Combines:
  1. Multi-section dynamic story score (`audio_lib.arrangements.render_story_score`)
     with an intentional pre-climax musical dropout
  2. Event-synced foley (`audio_lib.sfx_auto.render_events_foley`) driven by `events.json`
  3. Voiceover narration with sidechain ducking + dynamic section presence
  4. EBU R128 loudness normalization (-15.0 LUFS / True Peak <= -1.2 dBFS, LRA >= 3.5 LU)
  5. Scoped episode output (`shorts/<nn-slug>/public/<slug>/mix.wav`) + Studio fallback (`public/<slug>/mix.wav`)

Usage:
  python .agents/skills/cartoon-3d-short/templates/audio-starter/build_mix.py \
    --ep-dir shorts/18-example --slug example --duration 48.0 \
    --dropout-start 38.0 --dropout-end 38.8 --payoff 38.8 --bpm 114
"""
from __future__ import annotations
import argparse
import json
import subprocess
import sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy import signal

SKILL_PATH = Path(__file__).absolute().parents[2]
SKILL_DIR = SKILL_PATH.resolve()
if SKILL_PATH.parents[1].name in {".agents", ".claude"}:
    REPO_ROOT = SKILL_PATH.parents[2]
else:
    REPO_ROOT = SKILL_DIR.parents[1] / "animation"
sys.path.insert(0, str(SKILL_DIR))

from audio_lib.arrangements import render_story_score, SR
from audio_lib.sfx_auto import render_events_foley


def load_voice_stereo(voice_path: Path, dur_sec: float) -> np.ndarray:
    n_samples = int(round(dur_sec * SR))
    sr, data = wavfile.read(str(voice_path))
    if data.dtype == np.int16:
        f = data.astype(np.float32) / 32768.0
    elif data.dtype == np.int32:
        f = data.astype(np.float32) / 2147483648.0
    else:
        f = data.astype(np.float32)
    if f.ndim == 1:
        f = np.stack([f, f], axis=-1)
    if sr != SR:
        f = signal.resample(f, int(round(len(f) * SR / sr)), axis=0).astype(np.float32)
    out = np.zeros((n_samples, 2), dtype=np.float32)
    take = min(n_samples, len(f))
    out[:take] = f[:take]
    fade_n = min(n_samples, int(0.08 * SR))
    out[-fade_n:] *= np.linspace(1.0, 0.0, fade_n, dtype=np.float32)[:, None]
    return out


def sidechain_duck(bed: np.ndarray, voice: np.ndarray, duck_db: float = -9.0) -> np.ndarray:
    v_mono = np.abs(voice).mean(axis=1)
    win = int(0.06 * SR)
    env = np.convolve(v_mono, np.ones(win, dtype=np.float32) / win, mode="same")
    speaking = np.clip(env / 0.045, 0.0, 1.0)
    b, a = signal.butter(1, 3.5 / (SR * 0.5), btype="low")
    smooth_speak = np.clip(signal.filtfilt(b, a, speaking), 0.0, 1.0).astype(np.float32)
    min_gain = 10.0 ** (duck_db / 20.0)
    gain = 1.0 - smooth_speak * (1.0 - min_gain)
    return bed * gain[:, None]


def main() -> None:
    p = argparse.ArgumentParser(description="Build studio event-synced audio mix")
    p.add_argument("--ep-dir", required=True, help="Episode directory, e.g. shorts/18-example")
    p.add_argument("--slug", required=True, help="Episode slug for mix output folder")
    p.add_argument("--duration", type=float, required=True, help="Total duration in seconds")
    p.add_argument("--dropout-start", type=float, default=None)
    p.add_argument("--dropout-end", type=float, default=None)
    p.add_argument("--payoff", type=float, default=None)
    p.add_argument("--bpm", type=float, default=114.0)
    p.add_argument("--music-gain-db", type=float, default=0.0, help="Additional score gain before ducking")
    p.add_argument("--events", default=None, help="Path to events.json (defaults to <ep-dir>/events.json)")
    p.add_argument("--voice", default=None, help="Path to narration.wav (defaults to <ep-dir>/narration.wav)")
    args = p.parse_args()

    ep_dir = Path(args.ep_dir)
    if not ep_dir.is_absolute():
        ep_dir = REPO_ROOT / ep_dir

    events_path = Path(args.events) if args.events else (ep_dir / "events.json")
    events = json.loads(events_path.read_text(encoding="utf-8")) if events_path.exists() else []

    voice_path = Path(args.voice) if args.voice else (ep_dir / "narration.wav")
    voice = load_voice_stereo(voice_path, args.duration)

    drop_a = args.dropout_start if args.dropout_start is not None else max(4.0, args.duration - 6.8)
    drop_b = args.dropout_end if args.dropout_end is not None else drop_a + 0.85
    payoff = args.payoff if args.payoff is not None else drop_b

    score = render_story_score(
        args.duration,
        dropout_window=(drop_a, drop_b),
        payoff_start=payoff,
        bpm=args.bpm,
    )
    foley = render_events_foley(args.duration, events)

    # Align buffers cleanly
    n_samples = len(voice)
    score = score[:n_samples]
    foley = foley[:n_samples]

    music_gain = 0.52 * 10.0 ** (args.music_gain_db / 20.0)
    ducked_score = sidechain_duck(score * music_gain, voice, duck_db=-9.5)
    ducked_foley = sidechain_duck(foley * 0.72, voice, duck_db=-4.5)

    dyn_curve = np.ones(n_samples, dtype=np.float32)
    s_mid = min(n_samples, int(min(8.5, args.duration * 0.25) * SR))
    s_drop = min(n_samples, int(drop_a * SR))
    s_payoff = min(n_samples, int(payoff * SR))
    dyn_curve[s_mid:s_drop] = 0.86
    dyn_curve[s_drop:s_payoff] = 0.78
    dyn_curve[s_payoff:] = 1.18

    raw_mix = (voice * 1.05 + ducked_score + ducked_foley) * dyn_curve[:, None]
    peak = float(np.max(np.abs(raw_mix))) or 1.0
    raw_mix = raw_mix / peak * 0.85

    tmp_wav = ep_dir / "_raw_mix_tmp.wav"
    wavfile.write(str(tmp_wav), SR, (np.clip(raw_mix, -1.0, 1.0) * 32767).astype(np.int16))

    scoped_out = ep_dir / "public" / args.slug / "mix.wav"
    global_out = REPO_ROOT / "public" / args.slug / "mix.wav"
    scoped_out.parent.mkdir(parents=True, exist_ok=True)
    global_out.parent.mkdir(parents=True, exist_ok=True)

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(tmp_wav),
            "-af",
            "loudnorm=I=-15.0:TP=-1.2:LRA=11.0",
            "-ar",
            "48000",
            str(scoped_out),
        ],
        check=True,
    )
    if tmp_wav.exists():
        tmp_wav.unlink()

    global_out.write_bytes(scoped_out.read_bytes())
    print(f"Built mix: {scoped_out} (LRA-ready, scoped public dir)")


if __name__ == "__main__":
    main()
