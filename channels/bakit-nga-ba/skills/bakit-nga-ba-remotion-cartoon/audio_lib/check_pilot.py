"""Verify episode 48 review stems, cue coverage and measured output."""
import json
import sys
from pathlib import Path

import mido
import numpy as np
import soundfile as sf

folder = Path(sys.argv[1])
sheet = Path(__file__).resolve().parents[1] / "templates/audio-starter/pilot48.json"
cfg = json.loads(sheet.read_text())
frames = round(cfg["duration"] * 48000)


def read(name):
    x, rate = sf.read(folder / (name + ".wav"), dtype="float32")
    assert rate == 48000 and x.shape == (frames, 2), name
    assert np.isfinite(x).all() and abs(x).max() > .001, name
    return x


bed = sum(read(name) for name in cfg["mix"])
np.testing.assert_allclose(bed, read("backing"), atol=1e-6)
assert len(mido.MidiFile(folder / "score.mid").tracks) == 4
metrics = json.loads((folder / "metrics.json").read_text())
for key in "ABC":
    assert abs(read(key)).max() < 1
    assert abs(float(metrics[key]["input_i"]) + 15) <= .5
    assert float(metrics[key]["input_tp"]) <= -1

for event in cfg["events"]:
    for layer in event.get("layers", [event]):
        bus = layer.get("bus", "foley")
        start = round((event["sec"] + layer.get("offset", 0)) * 48000)
        assert abs(read(bus)[start:start+1600]).max() > .0001, event
print("Pilot checks passed. Confirm sync and audibility in playback.")
