"""Reusable multi-section synthesized musical arrangements with intentional dropouts.

Eliminates the monotonous 4-bar arpeggio loop anti-pattern (LRA ~ 1-3 LU) by
generating 4 distinct story sections:
  1. hook_mystery   (sparse, curious plucked motif)
  2. workshop_build (warm rhythmic marimba/guitar + bass pulse)
  3. pre_reveal_drop(intentional 0.55s musical silence/riser before climax!)
  4. fiesta_payoff  (bright brass/kulintang chordal celebration + percussion)
"""

from __future__ import annotations
import math
import numpy as np

SR = 48000


def _pluck_note(freq: float, dur: float, amp: float = 0.25, bright: float = 0.5) -> np.ndarray:
    n = max(1, int(dur * SR))
    t = np.arange(n, dtype=np.float32) / SR
    env = np.exp(-t * (4.2 + (1.0 - bright) * 3.0)) * np.minimum(1.0, t / 0.006)
    sig = (
        np.sin(2 * np.pi * freq * t)
        + 0.45 * bright * np.sin(2 * np.pi * freq * 2.0 * t)
        + 0.18 * bright * np.sin(2 * np.pi * freq * 3.0 * t)
    )
    return (sig * env * amp).astype(np.float32)


def _brass_chord(freqs: list[float], dur: float, amp: float = 0.18) -> np.ndarray:
    n = max(1, int(dur * SR))
    t = np.arange(n, dtype=np.float32) / SR
    attack = np.minimum(1.0, t / 0.045)
    release = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.08))
    env = attack * release * (0.82 + 0.18 * np.sin(2 * np.pi * 5.2 * t))
    out = np.zeros(n, dtype=np.float32)
    for f in freqs:
        out += (
            np.sin(2 * np.pi * f * t)
            + 0.55 * np.sin(2 * np.pi * f * 2 * t)
            + 0.28 * np.sin(2 * np.pi * f * 3 * t)
            + 0.12 * np.sin(2 * np.pi * f * 4 * t)
        )
    out *= env * (amp / max(1, len(freqs)))
    return out.astype(np.float32)


def _soft_shaker(dur: float, amp: float = 0.05, seed: int = 42) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = max(1, int(dur * SR))
    t = np.arange(n, dtype=np.float32) / SR
    noise = rng.standard_normal(n).astype(np.float32)
    # Simple high-frequency difference filter
    hp = np.diff(noise, prepend=noise[0])
    env = np.exp(-t * 28.0) * np.minimum(1.0, t / 0.003)
    return (hp * env * amp).astype(np.float32)


def _warm_kick(dur: float = 0.18, amp: float = 0.28) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    f_sweep = 54.0 + 95.0 * np.exp(-t * 32.0)
    phase = 2 * np.pi * np.cumsum(f_sweep) / SR
    env = np.exp(-t * 14.0) * np.minimum(1.0, t / 0.003)
    return (np.sin(phase) * env * amp).astype(np.float32)


def _add_at(buf: np.ndarray, clip: np.ndarray, t_sec: float, pan: float = 0.0) -> None:
    idx = int(round(t_sec * SR))
    if idx >= len(buf) or idx + len(clip) <= 0:
        return
    if idx < 0:
        clip = clip[-idx:]
        idx = 0
    end = min(len(buf), idx + len(clip))
    seg = clip[: end - idx]
    theta = (pan + 1.0) * (math.pi / 4.0)
    buf[idx:end, 0] += seg * math.cos(theta)
    buf[idx:end, 1] += seg * math.sin(theta)


def render_story_score(
    duration_sec: float,
    dropout_window: tuple[float, float] = (24.4, 25.3),
    payoff_start: float = 25.3,
    bpm: float = 112.0,
) -> np.ndarray:
    """Generates a stereo 48kHz multi-section narrative score with pre-climax dropout."""
    total_samples = int(math.ceil(duration_sec * SR))
    stereo = np.zeros((total_samples, 2), dtype=np.float32)

    beat_s = 60.0 / bpm
    # F major -> Dm7 -> Gm7 -> C7 warm Filipino folk-rondalla progression
    chords = [
        [174.61, 220.00, 261.63, 349.23],  # F
        [146.83, 220.00, 261.63, 329.63],  # Dm7
        [196.00, 233.08, 293.66, 349.23],  # Gm7
        [130.81, 196.00, 233.08, 329.63],  # C7
    ]

    t = 0.0
    step_idx = 0
    drop_a, drop_b = dropout_window

    while t < duration_sec:
        # Intentional musical dropout before climax reveal!
        if drop_a <= t < drop_b:
            t += beat_s * 0.5
            step_idx += 1
            continue

        bar_idx = (step_idx // 8) % len(chords)
        chord = chords[bar_idx]
        sub = step_idx % 8  # eighth-note grid

        if t < 6.6:
            # Section 1: Curious sparse hook (gentle high plucks, no drums)
            if sub in (0, 3, 6):
                note_f = chord[(sub // 2) % len(chord)] * 2.0
                _add_at(stereo, _pluck_note(note_f, 0.42, amp=0.14, bright=0.45), t, pan=-0.2 + 0.15 * (sub % 3))
        elif t < drop_a:
            # Section 2: Warm workshop curiosity groove (walking bass + marimba pluck + light shaker)
            if sub in (0, 4):
                _add_at(stereo, _pluck_note(chord[0] * 0.5, 0.36, amp=0.20, bright=0.25), t, pan=0.0)
            note_f = chord[sub % len(chord)] * (2.0 if sub % 2 == 1 else 1.0)
            _add_at(stereo, _pluck_note(note_f, 0.28, amp=0.15, bright=0.6), t, pan=0.25 if sub % 2 else -0.25)
            if sub % 2 == 1:
                _add_at(stereo, _soft_shaker(0.09, amp=0.035, seed=step_idx), t, pan=0.3)
        elif t >= payoff_start:
            # Section 4: Triumphant Fiesta Payoff! (Warm brass pads + bright rondalla melody + festive beat)
            if sub == 0:
                _add_at(stereo, _brass_chord([f * 2.0 for f in chord[1:]], beat_s * 3.8, amp=0.24), t, pan=0.0)
            if sub in (0, 4):
                _add_at(stereo, _warm_kick(0.18, amp=0.28), t, pan=0.0)
                _add_at(stereo, _pluck_note(chord[0] * 0.5, 0.35, amp=0.24, bright=0.35), t, pan=0.0)
            mel_f = chord[(sub * 2 + 1) % len(chord)] * 2.0
            _add_at(stereo, _pluck_note(mel_f, 0.26, amp=0.20, bright=0.85), t, pan=-0.3 + 0.6 * (sub % 2))
            _add_at(stereo, _soft_shaker(0.08, amp=0.055, seed=step_idx + 900), t, pan=-0.25)

        t += beat_s * 0.5
        step_idx += 1

    # Add a subtle upward anticipation chime right at the end of the dropout!
    if drop_b < duration_sec:
        for k, f in enumerate([523.25, 659.25, 783.99, 1046.50]):
            _add_at(stereo, _pluck_note(f, 0.35, amp=0.22, bright=0.9), drop_b - 0.22 + k * 0.045, pan=-0.3 + k * 0.2)

    return stereo
