"""Build a separate A/B/C review. Times are seconds from the narration start."""

import argparse
import json
import subprocess
from functools import lru_cache
from pathlib import Path

import mido
import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy import signal
from scipy.ndimage import maximum_filter1d

import sfx_auto as fx

SR = fx.SR
CACHE = Path(__file__).resolve().parents[3] / "animation/out/vcsl"
PARTS = ("lead", "bass", "harmony", "rhythm")


def read(path):
    x, rate = sf.read(path, dtype="float32", always_2d=True)
    if rate != SR:
        x = signal.resample_poly(x, SR, rate, axis=0)
    return np.broadcast_to(x, (len(x), 2))


@lru_cache(None)
def sample(file):
    x = read(CACHE / file).mean(axis=1)
    x /= max(abs(x).max(), 1e-7)
    return x[max(0, np.argmax(abs(x) > 0.04) - 48) :]


def play(bus, t, x, gain, pan=0, dur=2, speed=1):
    if not -1 <= pan <= 1 or speed <= 0 or dur <= 0:
        raise ValueError("Invalid pan, speed or duration")
    y = np.interp(
        np.arange(0, min(len(x), SR * dur * speed), speed), np.arange(len(x)), x
    )
    fade = min(len(y), 2400)
    y[-fade:] *= np.linspace(1, 0, fade)
    fx._add_stereo(bus, y * gain, t, pan)


def compose(cfg, buses, bank, out):
    midi = mido.MidiFile()
    roots = {}
    for item in bank["Marimba"]:
        pitch = item["name"].split("_")[-3]
        roots[12 * (int(pitch[1]) + 1) + "C D EF G A B".index(pitch[0])] = item["file"]
    for channel, part in enumerate(PARTS):
        track = midi.add_track(part)
        track.append(mido.Message("program_change", program=12, channel=channel))
        events = []
        for start, end, bpm, chord, pattern, level in cfg["sections"]:
            if (
                not 0 <= start < end <= cfg["duration"]
                or not 40 <= bpm <= 220
                or not pattern
            ):
                raise ValueError("Invalid section")
            for i, t in enumerate(np.arange(start, end - 0.05, 30 / bpm)):
                j = i % 8
                note = pattern[i % len(pattern)]
                if part == "rhythm":
                    if level < 0.7 or j % 2 == 0:
                        continue
                    pool = bank["Shaker, Small"]
                    play(
                        buses[part],
                        t,
                        sample(pool[i % len(pool)]["file"]),
                        0.056 * level,
                        0.32,
                        0.14,
                    )
                    events.append((t, 70, 52, 0.12))
                    continue
                if part == "bass":
                    note = chord[0] - 24 + (7 if j == 4 else 0) if j in (0, 4) else None
                if part == "harmony":
                    note = (
                        chord[(i // 2) % len(chord)] - 12
                        if j in (2, 5, 7) and level > 0.5
                        else None
                    )
                if note is None:
                    continue
                root = min(roots, key=lambda k: abs(k - note))
                gain, pan = {
                    "lead": (0.19, -0.15),
                    "bass": (0.22, 0),
                    "harmony": (0.12, 0.2),
                }[part]
                length = min(end - t, 0.85 if part == "bass" else 0.52)
                play(
                    buses[part],
                    t,
                    sample(roots[root]),
                    gain * level,
                    pan,
                    length,
                    2 ** ((note - root) / 12),
                )
                events.append((t, note, round(90 * level), length))
        last = 0
        # Absolute seconds encoded at 480 PPQ and MIDI's default 120 BPM.
        for tick, on, n, v in sorted(
            (round((t + off) * 960), on, n, v)
            for t, n, v, d in events
            for off, on in [(0, True), (d, False)]
        ):
            track.append(
                mido.Message(
                    "note_on" if on else "note_off",
                    note=n,
                    velocity=v,
                    time=tick - last,
                    channel=9 if part == "rhythm" else channel,
                )
            )
            last = tick
    midi.save(out / "score.mid")


def effects(cfg, buses, bank):
    synth = dict(
        popBadge=fx.sfx_pop_badge,
        metalTap=fx.sfx_metal_tap,
        tapeSmooth=fx.sfx_tape_smooth,
        whipPan=fx.sfx_whip_whoosh,
        crankTurn=fx.sfx_crank_ratchet,
        electricSpark=fx.sfx_electric_spark,
        chalkWrite=fx.sfx_chalk_write,
        crowdCheer=fx.sfx_crowd_cheer,
    )
    for i, event in enumerate(cfg["events"]):
        t = event["sec"]
        if not 0 <= t < cfg["duration"]:
            raise ValueError(event)
        for layer in event.get("layers", [event]):
            name = layer["type"]
            bus = layer.get("bus", "foley")
            dur = layer.get("dur", event.get("dur", 2))
            if name in synth:
                x = synth[name]()
            elif name in bank:
                pool = bank[name]
                x = sample(pool[i % len(pool)]["file"])
            else:
                raise ValueError("Unknown sound " + name)
            play(
                buses[bus],
                t + layer.get("offset", -0.06 if name == "whipPan" else 0),
                x,
                layer.get("gain", 0.8 if name in synth else 0.32),
                event.get("pan", 0),
                dur,
                layer.get("speed", 1),
            )
    rng = np.random.default_rng(48)
    for start, end, kind, gain in cfg["ambience"]:
        if not 0 <= start < end <= cfg["duration"]:
            raise ValueError(kind)
        n = round((end - start) * SR)
        band = {"room": [100, 650], "street": [85, 1200], "grill": [2400, 8800]}[kind]
        x = signal.sosfilt(
            signal.butter(2, band, fs=SR, btype="bandpass", output="sos"),
            rng.normal(size=n),
        )
        if kind == "grill":
            x += rng.binomial(1, 0.003, n) * rng.normal(0, 6, n)
        x *= np.minimum(1, signal.windows.hann(n) * 10)
        play(buses["ambience"], start, x / x.std(), gain, 0, end - start)


def master(path, mix):
    delta = -15 - pyln.Meter(SR).integrated_loudness(mix)
    x = mix * 10 ** (delta / 20)
    # Soft knee only on transients above the headroom threshold.
    x = np.sign(x) * (
        np.minimum(abs(x), 0.63) + 0.16 * np.tanh(np.maximum(abs(x) - 0.63, 0) / 0.16)
    )
    sf.write(path, x, SR, subtype="FLOAT")
    result = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(path),
            "-af",
            "loudnorm=print_format=json",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    stats = json.loads(
        result.stderr[result.stderr.rindex("{") : result.stderr.rindex("}") + 1]
    )
    if (
        abs(float(stats["input_i"]) + 15) > 0.5
        or float(stats["input_tp"]) > -1
        or sf.info(path).frames != len(mix)
    ):
        raise ValueError(stats)
    return {k: stats[k] for k in ("input_i", "input_tp", "input_lra")}


def build(cfg, voice, baseline, out):
    n = round(SR * cfg["duration"])
    voice = read(voice)[:n]
    baseline = read(baseline)[:n]
    if len(voice) != n or len(baseline) != n:
        raise ValueError("Source shorter than review window")
    bank = {}
    for row in json.loads((CACHE / "index.json").read_text()):
        bank.setdefault(row["group"], []).append(row)
    out.mkdir(parents=True, exist_ok=False)
    buses = {
        name: np.zeros_like(voice)
        for name in (*PARTS, "foley", "accents", "transitions", "ambience")
    }
    compose(cfg, buses, bank, out)
    effects(cfg, buses, bank)
    envelope = maximum_filter1d(abs(voice).max(axis=1), 4801)
    speech = signal.sosfilt(
        signal.butter(1, 5, fs=SR, output="sos"), np.clip(envelope / 0.06, 0, 1)
    )[:, None]
    for key, x in buses.items():
        gain, duck = cfg["mix"][key]
        x *= 10 ** ((gain - duck * speech) / 20)
        sf.write(out / (key + ".wav"), x, SR, subtype="FLOAT")
    b = sum(buses[k] for k in PARTS) + buses["foley"]
    c = b + buses["accents"] + buses["transitions"] + buses["ambience"]
    report = {
        key: master(out / (key + ".wav"), voice + bed)
        for key, bed in [("A", baseline), ("B", b), ("C", c)]
    }
    print(report)
    (out / "metrics.json").write_text(json.dumps(report, indent=2))
    sf.write(out / "backing.wav", c, SR, subtype="FLOAT")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    for name in ("cues", "voice", "baseline", "out"):
        p.add_argument(name, type=Path)
    a = p.parse_args()
    build(
        json.loads(a.cues.read_text(encoding="utf-8-sig")), a.voice, a.baseline, a.out
    )
