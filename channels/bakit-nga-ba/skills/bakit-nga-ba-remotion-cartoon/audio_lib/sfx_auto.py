"""Event-driven automatic foley & ambience synthesizer synced to `events.json`.

Reads exact visual frame events exported from `PLAN.ts` (`whipPan`, `popBadge`,
`metalTap`, `tapeSmooth`, `crankTurn`, `brushSpark`, `crowdCheer`, `chalkWrite`)
so audio transients lock within <= 1 frame (33 ms) of character & camera motion.
"""

from __future__ import annotations
import math
from typing import Any
import numpy as np

SR = 48000


def _add_stereo(buf: np.ndarray, mono: np.ndarray, t_sec: float, pan: float = 0.0) -> None:
    idx = int(round(t_sec * SR))
    if idx >= len(buf) or idx + len(mono) <= 0:
        return
    if idx < 0:
        mono = mono[-idx:]
        idx = 0
    end = min(len(buf), idx + len(mono))
    seg = mono[: end - idx]
    theta = (pan + 1.0) * (math.pi / 4.0)
    buf[idx:end, 0] += seg * math.cos(theta)
    buf[idx:end, 1] += seg * math.sin(theta)


def sfx_whip_whoosh(dur: float = 0.22, amp: float = 0.34, seed: int = 11) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    noise = rng.standard_normal(n).astype(np.float32)
    # Band-swept air whoosh
    sweep = np.sin(2 * np.pi * (160 + 620 * np.sin(np.pi * t / dur)) * t)
    env = np.sin(np.pi * t / dur) ** 1.6
    # Smooth moving average + tonal air
    kernel = np.ones(18, dtype=np.float32) / 18.0
    shaped = np.convolve(noise, kernel, mode="same") * 0.75 + sweep * 0.25
    return (shaped * env * amp).astype(np.float32)


def sfx_pop_badge(amp: float = 0.28) -> np.ndarray:
    dur = 0.13
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    f = 420.0 + 680.0 * (t / dur)
    phase = 2 * np.pi * np.cumsum(f) / SR
    env = np.exp(-t * 24.0) * np.minimum(1.0, t / 0.004)
    return (np.sin(phase) * env * amp).astype(np.float32)


def sfx_metal_tap(amp: float = 0.26) -> np.ndarray:
    dur = 0.24
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    modes = (
        np.sin(2 * np.pi * 612 * t) * np.exp(-t * 22)
        + 0.65 * np.sin(2 * np.pi * 1148 * t) * np.exp(-t * 34)
        + 0.4 * np.sin(2 * np.pi * 1890 * t) * np.exp(-t * 48)
    )
    return (modes * np.minimum(1.0, t / 0.002) * amp).astype(np.float32)


def sfx_tape_smooth(dur: float = 0.36, amp: float = 0.18, seed: int = 23) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    noise = np.diff(rng.standard_normal(n).astype(np.float32), prepend=0.0)
    env = np.sin(np.pi * t / dur) * (0.7 + 0.3 * np.sin(2 * np.pi * 14 * t))
    return (noise * env * amp * 0.45).astype(np.float32)


def sfx_crank_ratchet(amp: float = 0.20) -> np.ndarray:
    dur = 0.11
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    clicks = np.zeros(n, dtype=np.float32)
    for c_t in (0.0, 0.038, 0.075):
        i0 = int(c_t * SR)
        seg_n = min(n - i0, int(0.025 * SR))
        st = np.arange(seg_n, dtype=np.float32) / SR
        clicks[i0 : i0 + seg_n] += np.sin(2 * np.pi * 920 * st) * np.exp(-st * 130)
    creak = 0.35 * np.sin(2 * np.pi * 240 * t) * np.exp(-t * 20)
    return ((clicks + creak) * amp).astype(np.float32)


def sfx_electric_spark(amp: float = 0.22, seed: int = 77) -> np.ndarray:
    rng = np.random.default_rng(seed)
    dur = 0.14
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    zap = np.sin(2 * np.pi * (1450 - 600 * (t / dur)) * t) + 0.6 * rng.standard_normal(n).astype(np.float32)
    env = np.exp(-t * 30.0)
    return (zap * env * amp * 0.5).astype(np.float32)


def sfx_chalk_write(dur: float = 0.45, amp: float = 0.15, seed: int = 55) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    grain = np.diff(rng.standard_normal(n).astype(np.float32), prepend=0.0)
    cadence = np.maximum(0.0, np.sin(2 * np.pi * 9.5 * t))
    env = np.sin(np.pi * t / dur) * cadence
    return (grain * env * amp * 0.4).astype(np.float32)


def sfx_crowd_cheer(dur: float = 2.6, amp: float = 0.24, seed: int = 99) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    env = np.minimum(1.0, t / 0.22) * np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.65))
    # Warm formant-like celebratory murmur + handclaps
    murmur = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(32, dtype=np.float32) / 32.0, mode="same")
    chants = (
        0.25 * np.sin(2 * np.pi * 330 * t + 0.4 * np.sin(2 * np.pi * 6 * t))
        + 0.2 * np.sin(2 * np.pi * 440 * t + 0.4 * np.sin(2 * np.pi * 5.3 * t))
    )
    claps = np.zeros(n, dtype=np.float32)
    for k in range(28):
        ct = float(rng.uniform(0.05, dur - 0.15))
        ci = int(ct * SR)
        cn = min(n - ci, int(0.018 * SR))
        st = np.arange(cn, dtype=np.float32) / SR
        claps[ci : ci + cn] += rng.standard_normal(cn).astype(np.float32) * np.exp(-st * 180) * 0.45
    return ((murmur * 0.4 + chants * 0.25 + claps) * env * amp).astype(np.float32)


def render_events_foley(duration_sec: float, events: list[dict[str, Any]]) -> np.ndarray:
    """Synthesizes a stereo 48kHz foley & ambience bed directly from exported `events.json`."""
    total_samples = int(math.ceil(duration_sec * SR))
    stereo = np.zeros((total_samples, 2), dtype=np.float32)

    # Gentle warm evening plaza breeze / room tone (-40 dBFS floor so silences never sound dead)
    rng = np.random.default_rng(2026)
    tone = np.convolve(
        rng.standard_normal(total_samples).astype(np.float32),
        np.ones(64, dtype=np.float32) / 64.0,
        mode="same",
    )
    stereo[:, 0] += tone * 0.008
    stereo[:, 1] += np.roll(tone, 240) * 0.008

    for idx, ev in enumerate(events):
        kind = ev.get("type", "")
        t = float(ev.get("sec", 0.0))
        pan = float(ev.get("pan", 0.0))

        if kind == "whipPan":
            _add_stereo(stereo, sfx_whip_whoosh(seed=100 + idx), max(0.0, t - 0.06), pan=pan)
        elif kind == "popBadge":
            _add_stereo(stereo, sfx_pop_badge(), t, pan=pan)
        elif kind == "metalTap":
            _add_stereo(stereo, sfx_metal_tap(), t, pan=pan)
        elif kind == "tapeSmooth":
            _add_stereo(stereo, sfx_tape_smooth(seed=200 + idx), t, pan=pan)
        elif kind == "crankTurn":
            _add_stereo(stereo, sfx_crank_ratchet(), t, pan=pan)
        elif kind == "electricSpark":
            _add_stereo(stereo, sfx_electric_spark(seed=300 + idx), t, pan=pan)
        elif kind == "chalkWrite":
            _add_stereo(stereo, sfx_chalk_write(seed=400 + idx), t, pan=pan)
        elif kind == "crowdCheer":
            _add_stereo(stereo, sfx_crowd_cheer(dur=float(ev.get("dur", 2.8)), seed=500 + idx), t, pan=0.0)

    return stereo
