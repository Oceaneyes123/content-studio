"""Conform the authored board and audio cues to the selected Jesse narration."""
import hashlib
import json
import re
from difflib import SequenceMatcher
from pathlib import Path


here = Path(__file__).resolve().parent
animation = here.parents[2]
episode = animation.parents[2] / "productions/bakit-nga-ba/53-bakit-fast-food-pa-rin"
take = episode / "jesse"


def key(text):
    return "".join(ch for ch in text.casefold() if ch.isalnum())


def write_json(path, content):
    path.write_text(json.dumps(content, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main():
    timing = json.loads((take / "timing.json").read_text(encoding="utf-8"))
    source = episode / "SCRIPT.md"
    for name, path in (("audio", take / "narration.wav"), ("script", source)):
        if timing[f"{name}_sha256"] != hashlib.sha256(path.read_bytes()).hexdigest():
            raise ValueError(f"Timing refers to a different {name} version")
    script = source.read_text(encoding="utf-8").split("## Salaysay", 1)[1].split()
    words = timing["words"]
    matcher = SequenceMatcher(None, list(map(key, script)), [key(w["word"]) for w in words], autojunk=False)
    mapped = {i + j: k + j for i, k, size in matcher.get_matching_blocks() for j in range(size)}
    board = (episode / "STORYBOARD.md").read_text(encoding="utf-8").split("## Shot board", 1)[1].split("## Sound spotting", 1)[0]
    cues = re.findall(r"^\| \d+\.\d+–\d+\.\d+ \| (.*?) \|", board, re.M)
    starts, position = [], 0
    for cue in cues:
        needle = list(map(key, cue.split()))
        anchor = next(i for i in range(position, len(script)) if list(map(key, script[i:i + len(needle)])) == needle)
        pair = next(i for i in range(anchor, anchor + len(needle)) if i in mapped)
        if pair != anchor:
            print(f"Check shot {len(starts) + 1}: {cue!r} anchors on {script[pair]!r}")
        starts.append(round(words[mapped[pair]]["start"] * 30) / 30)
        position = anchor + len(needle)
    starts[0] = 0
    # Leave time for the number to turn toward camera within the first sentence.
    starts[1] = max(starts[1], min(2.8, starts[2] - .5))
    duration = timing["duration_seconds"]
    if len(starts) != 23 or any(a >= b for a, b in zip(starts, starts[1:] + [duration])):
        raise ValueError("The board must contain 23 consecutive positive-duration shots")
    write_json(here / "cuts.json", {"starts": starts, "durationSec": duration})

    # Each cue follows the matching animation phase in locations.ts.
    events = []
    for index, phase, kind in [
        (0, .12, "metalTap"), (0, .34, "Woodblock"), (1, .55, "tapeSmooth"),
        (2, .26, "metalTap"), (3, .45, "metalTap"), (7, .6, "Woodblock"),
        (8, .54, "Woodblock"), (12, .43, "tapeSmooth"), (13, .47, "metalTap"),
        (14, .65, "Woodblock"), (15, .51, "tapeSmooth"), (16, .74, "Woodblock"),
        (17, .26, "tapeSmooth"), (18, .41, "Woodblock"), (19, .64, "metalTap"),
        (19, .81, "Frame Drum"), (21, .55, "Woodblock"),
    ]:
        when = starts[index] + ((starts[index + 1] - starts[index]) * phase)
        events.append({"sec": when, "type": kind, "gain": .62, "vary": True, "duck_db": 3, "mask": "bright"})
    sections = [
        [0, starts[2], 95, [57, 60, 64], [64, None, 67, None, 69, None, None, 64], .46],
        [starts[2], starts[5], 95, [53, 57, 60], [60, None, None, 65, 64, None], .48],
        [starts[5], starts[11] - .26, 95, [55, 59, 62], [62, None, 64, 67, None, 62], .63],
        [starts[11], starts[13], 95, [60, 64, 67], [None, 67, 69, None, 72, None, 67], .5],
        [starts[13], starts[17], 95, [60, 64, 67], [64, None, 67, None, 72, 71, None], .69],
        [starts[17], starts[20], 95, [53, 57, 60], [65, None, 60, 62, None, 57, None], .72],
        [starts[20], duration, 95, [57, 60, 64], [64, None, 67, None, 64, None], .51],
    ]
    write_json(here / "audio-cues.json", {
        "style": "warm", "duration": duration, "sections": sections, "events": events,
        "ambience": [[0, starts[11], "room", .004], [starts[11], starts[17], "grill", .005],
                     [starts[17], starts[20], "grill", .010], [starts[20], duration, "room", .004]],
        "mix": {"lead": [2, 5], "bass": [1, 4], "harmony": [-1, 5], "rhythm": [-4, 5],
                "foley": [3, 2], "accents": [0, 5], "ambience": [-3, 3], "transitions": [-4, 4]},
    })
    print(f"{duration:.3f}s, {len(starts)} shots, {len(events)} sound cues, {len(timing['mismatches'])} ASR flags")


if __name__ == "__main__":
    main()
