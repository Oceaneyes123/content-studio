#!/usr/bin/env python3
"""Step 8 (what-if-animation): Synthesize wind, rain, footsteps, watch click/ticks,
exact-frame punch impact + sparks, unfreeze crash, and quiet music bed under voice_trimmed.wav.
"""

import json
import math
import wave
from pathlib import Path

import numpy as np

OUT_DIR = Path(__file__).resolve().parents[2] / "artifacts" / "what-if-sample"
SR = 44100
DURATION = 60.0
N = int(SR * DURATION)


def read_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        data = wf.readframes(wf.getnframes())
    return np.frombuffer(data, dtype=np.int16).astype(np.float32) / 32768.0


def write_wav(path: Path, samples: np.ndarray) -> None:
    pcm = (np.clip(samples, -0.99, 0.99) * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def one_pole_lp(x: np.ndarray, alpha: float) -> np.ndarray:
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha * (x[i] - acc)
        y[i] = acc
    return y


def add_tone(buf: np.ndarray, start_s: float, dur_s: float, freq: float, amp: float, decay: float = 3.0):
    i0 = int(start_s * SR)
    i1 = min(N, int((start_s + dur_s) * SR))
    if i1 <= i0:
        return
    t = np.arange(i1 - i0, dtype=np.float32) / SR
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * decay)
    buf[i0:i1] += amp * env * (np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(4 * np.pi * freq * t) * np.exp(-t * 6.0))


def add_thud(buf: np.ndarray, start_s: float, amp: float = 0.55, f0: float = 155.0, f1: float = 38.0, dur_s: float = 0.36):
    i0 = int(start_s * SR)
    i1 = min(N, int((start_s + dur_s) * SR))
    if i1 <= i0:
        return
    t = np.arange(i1 - i0, dtype=np.float32) / SR
    freq = f0 * np.exp(np.log(f1 / f0) * (t / dur_s))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.minimum(1.0, t / 0.003) * np.exp(-t * 10.5)
    buf[i0:i1] += amp * env * np.sin(phase)


def main():
    rng = np.random.default_rng(4217)
    voice = read_wav(OUT_DIR / "voice_trimmed.wav")
    if len(voice) < N:
        voice = np.pad(voice, (0, N - len(voice)))
    else:
        voice = voice[:N]

    sfx = np.zeros(N, dtype=np.float32)
    music = np.zeros(N, dtype=np.float32)
    t_all = np.arange(N, dtype=np.float32) / SR

    # 1. Rain & Wind Bed (full in S1 0–12.56s & S4 40.35–60s; eerie frozen stillness in S2 & S3!)
    raw_noise = rng.standard_normal(N).astype(np.float32)
    # Fast vector-smoothed pink-ish rain
    rain = np.convolve(raw_noise, np.ones(6, dtype=np.float32) / 6.0, mode="same")
    rain_env = np.where((t_all < 12.56) | (t_all >= 40.35), 1.0, 0.08).astype(np.float32)
    # Smooth envelope edges around freeze/unfreeze
    rain_env = np.convolve(rain_env, np.ones(int(0.18 * SR), dtype=np.float32) / int(0.18 * SR), mode="same")
    wind_sw = 0.055 + 0.028 * np.sin(2 * np.pi * 0.22 * t_all)
    sfx += rain * rain_env * wind_sw

    # Subtle icy suspended-time drone hum (12.56s -> 40.35s)
    f_mask = ((t_all >= 12.56) & (t_all < 40.35)).astype(np.float32)
    f_mask = np.convolve(f_mask, np.ones(int(0.25 * SR), dtype=np.float32) / int(0.25 * SR), mode="same")
    sfx += f_mask * 0.045 * (np.sin(2 * np.pi * 65.4 * t_all) + 0.45 * np.sin(2 * np.pi * 130.8 * t_all))

    # 2. Footsteps (Rival sprint in S1 8.4–10.6s + Charge in S3 24.45–26.6s)
    for ft in np.arange(8.5, 10.55, 0.24):
        add_thud(sfx, float(ft), amp=0.14, f0=110.0, f1=45.0, dur_s=0.10)
    for ft in np.arange(24.55, 26.55, 0.22):
        add_thud(sfx, float(ft), amp=0.18, f0=125.0, f1=42.0, dur_s=0.11)

    # 3. Stopwatch Click & Freeze Snap (12.56s)
    add_tone(sfx, 12.56, 0.14, 2480.0, 0.28, decay=38.0)
    add_thud(sfx, 12.56, amp=0.45, f0=220.0, f1=34.0, dur_s=0.65)
    # Slow suspended clock ticks during frozen S2/S3!
    for tt in np.arange(13.5, 39.8, 1.0):
        add_tone(sfx, float(tt), 0.06, 1780.0 if int(tt) % 2 == 0 else 1520.0, 0.055, decay=55.0)

    # 4. EXACT 3-FRAME PUNCH IMPACT (29.82s) + Spark crackle + Whoosh!
    w0 = int(29.66 * SR)
    w1 = int(29.84 * SR)
    tw = np.arange(w1 - w0, dtype=np.float32) / SR
    sfx[w0:w1] += rng.standard_normal(w1 - w0).astype(np.float32) * np.sin((tw / 0.18) * np.pi) * 0.22
    add_thud(sfx, 29.82, amp=0.72, f0=180.0, f1=30.0, dur_s=0.42)
    # Crisp spark hiss burst
    s0 = int(29.82 * SR)
    s1 = int(30.45 * SR)
    ts = np.arange(s1 - s0, dtype=np.float32) / SR
    sfx[s0:s1] += rng.standard_normal(s1 - s0).astype(np.float32) * np.exp(-ts * 7.5) * 0.24
    add_tone(sfx, 29.82, 0.22, 920.0, 0.18, decay=18.0)

    # Counter-elbow hit (34.18s)
    add_thud(sfx, 34.18, amp=0.48, f0=160.0, f1=36.0, dur_s=0.28)
    # Watch pop metallic chime (35.64s)
    add_tone(sfx, 35.64, 0.55, 1320.0, 0.14, decay=7.5)
    # Dive slide + Catch snap (38.10s)
    add_thud(sfx, 38.10, amp=0.26, f0=120.0, f1=55.0, dur_s=0.18)
    # Crown Slam Shut & Rain Crash Down (40.30s)
    add_tone(sfx, 40.30, 0.18, 2600.0, 0.30, decay=30.0)
    add_thud(sfx, 40.30, amp=0.58, f0=240.0, f1=36.0, dur_s=0.75)

    # 5. Quiet atmospheric music bed (dark minor suspense -> warm major dawn resolve)
    def midi_hz(m): return 440.0 * (2.0 ** ((m - 69.0) / 12.0))
    chords = [
        # S1 rainy dusk Dm -> Bb
        (0.0, 6.0, [50, 57, 62, 65]), (6.0, 6.2, [46, 53, 58, 62]),
        # S2 frozen cyan C -> Gm
        (12.2, 6.2, [48, 55, 60, 63]), (18.4, 6.0, [43, 50, 55, 58]),
        # S3 crimson clash Am -> F -> E
        (24.4, 5.4, [45, 52, 57, 60]), (29.8, 3.6, [41, 48, 53, 57]), (33.4, 3.6, [40, 47, 52, 56]),
        # S4 warm dawn resolve F -> C -> G -> Fmaj9
        (37.0, 5.2, [41, 53, 57, 60]), (42.2, 5.8, [48, 55, 60, 64]), (48.0, 5.5, [43, 50, 55, 59]), (53.5, 6.5, [41, 53, 57, 60, 64]),
    ]
    for st, dur, notes in chords:
        i0 = int(st * SR)
        i1 = min(N, int((st + dur) * SR))
        tt = np.arange(i1 - i0, dtype=np.float32) / SR
        env = np.minimum(1.0, tt / 0.45) * np.minimum(1.0, np.maximum(0.0, (dur - tt) / 0.65))
        chord_sig = np.zeros_like(tt)
        for m in notes:
            chord_sig += np.sin(2 * np.pi * midi_hz(m) * tt) * 0.25
        music[i0:i1] += chord_sig * env * 0.22

    # Subtle piano arpeggio sparkle in Dawn (45–59s)
    for idx, m in enumerate([65, 69, 72, 76, 72, 69, 77, 81, 79, 76, 72, 76]):
        add_tone(music, 45.2 + idx * 1.05, 1.8, midi_hz(m), 0.085, decay=1.8)

    # Dynamic ducking: drop music & heavy rain slightly whenever voice speaks!
    v_win = int(0.08 * SR)
    v_env = np.convolve(np.abs(voice), np.ones(v_win, dtype=np.float32) / v_win, mode="same")
    duck = np.clip(1.0 - v_env * 3.8, 0.36, 1.0).astype(np.float32)

    mix = voice * 1.02 + sfx * 0.62 + music * duck * 0.56

    # Gentle fade-in (0.2s) and fade-out (1.2s)
    fi = int(0.2 * SR)
    fo = int(1.2 * SR)
    mix[:fi] *= np.linspace(0, 1, fi, dtype=np.float32)
    mix[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)

    peak = float(np.max(np.abs(mix))) or 1.0
    if peak > 0.94:
        mix *= (0.94 / peak)

    out_sfx = OUT_DIR / "sound_bed.wav"
    out_mix = OUT_DIR / "final_mix.wav"
    write_wav(out_sfx, sfx * 0.62 + music * 0.56)
    write_wav(out_mix, mix)
    print(f"Wrote {out_sfx} and {out_mix} (peak={float(np.max(np.abs(mix))):.2f})")


if __name__ == "__main__":
    main()
