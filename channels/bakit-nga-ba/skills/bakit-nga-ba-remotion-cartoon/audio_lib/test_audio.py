"""Run with python audio_lib/test_audio.py. No production assets required."""

import json
import tempfile
from pathlib import Path
from unittest.mock import patch

import numpy as np
import soundfile as sf
import review as r


def test_audio():
    cfg = json.loads(
        (
            Path(__file__).resolve().parents[1] / "templates/audio-starter/warm.json"
        ).read_text()
    )
    n = round(cfg["duration"] * r.SR)
    buses = {key: np.ones((n, 2), dtype="float32") for key in r.PARTS}
    r.protect_contacts(cfg, buses)
    hit = round(1.2 * r.SR)
    assert np.isclose(buses["lead"][hit, 0], 10 ** (-3 / 20))
    assert buses["bass"][hit, 0] == buses["lead"][0, 0] == 1
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        t = np.arange(n) / r.SR
        sf.write(root / "voice.wav", 0.1 * np.sin(1200 * t), r.SR)
        sf.write(root / "tone.wav", np.sin(1600 * t) * np.exp(-4 * t), r.SR)
        groups = [
            "Soft Piano",
            "Marimba",
            "Woodblock",
            "Cajon",
            "Frame Drum",
            "Shaker, Small",
        ]
        rows = [
            dict(
                group=g,
                file="tone.wav",
                name=(
                    "GPiano_sus_C4_v1_rr1_Player"
                    if g == "Soft Piano"
                    else "test_C4_med_rr1"
                ),
            )
            for g in groups
        ]
        (root / "index.json").write_text(json.dumps(rows))
        cfg.update(
            compare_acoustic=True,
            samples={"guitar": {"60": "tone.wav"}, "strings": {"55": "tone.wav"}},
        )
        with patch.object(r, "CACHE", root):
            r.sample.cache_clear()
            r.build(cfg, root / "voice.wav", root / "voice.wav", root / "test")
            for part in r.PARTS:
                x, rate = sf.read(root / "test" / (part + ".wav"))
                assert rate == r.SR and len(x) == n and np.max(abs(x)) > 0
                assert not x[[0, -1]].any()
            midi = r.mido.MidiFile(root / "test" / "score.mid")
            ticks = 0
            for msg in midi.tracks[1]:
                ticks += msg.time
                if msg.type == "note_on" and ticks < 3840:
                    assert ticks % 320 == 0
            cfg.update(style="legacy", compare_acoustic=False)
            r.build(cfg, root / "voice.wav", root / "voice.wav", root / "legacy")
            r.sample.cache_clear()


if __name__ == "__main__":
    test_audio()
