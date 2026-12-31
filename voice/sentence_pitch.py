"""Compare sentence openings and endings in an aligned voice audition."""

import argparse
import hashlib
import json
import re
from pathlib import Path

import numpy as np


def sentences(words):
    group = []
    for word in words:
        group.append(word)
        if re.search(r"""[.!?…]["'”’)]*$""", word["word"]):
            yield group
            group = []
    if group:
        yield group


def edges(times, hz, start, end):
    """Measure up to 300 ms of voiced frames at each end without overlap."""
    voiced = hz[(times >= start) & (times < end) & (hz > 0)]
    size = min(30, len(voiced) // 2)
    if size < 8:
        return np.nan, np.nan
    return np.median(voiced[:size]), np.median(voiced[-size:])


def main():
    import parselmouth

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wav", type=Path)
    parser.add_argument("timing", type=Path)
    parser.add_argument("--limit", type=int)
    args = parser.parse_args()
    timing = json.loads(args.timing.read_text(encoding="utf-8-sig"))
    with args.wav.open("rb") as audio:
        if hashlib.file_digest(audio, "sha256").hexdigest() != timing["audio_sha256"]:
            parser.error("Timing belongs to another WAV. Align this take first.")
    groups = list(sentences(timing["words"]))[:args.limit]
    if not groups:
        parser.error("No sentences to measure.")
    sound = parselmouth.Sound(str(args.wav))
    pitch = sound.to_pitch(time_step=0.01, pitch_floor=75, pitch_ceiling=450)
    times, hz = pitch.xs(), pitch.selected_array["frequency"]
    rows = []
    print("Time     Open   End (Hz)   Sentence")
    for group in groups:
        start, end = group[0]["start"], group[-1]["end"]
        opening, ending = edges(times, hz, start, end)
        rows.append((opening, ending))
        print(f"{start:6.2f}  {opening:5.0f} {ending:5.0f}        {group[0]['word']} … {group[-1]['word']}")
    valid = np.array(rows)
    valid = valid[np.isfinite(valid).all(axis=1)]
    if len(valid) >= 2:
        opening, ending = np.std(12 * np.log2(valid), axis=0)
        print(f"SD across {len(valid)} sentences in semitones  open {opening:.2f}  end {ending:.2f}")


if __name__ == "__main__":
    main()
