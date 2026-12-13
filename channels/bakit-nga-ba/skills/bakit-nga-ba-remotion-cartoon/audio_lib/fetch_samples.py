"""Fetch a fixed CC0 VCSL selection into a shared local cache."""

import hashlib
import json
import urllib.request
from pathlib import Path
from urllib.parse import quote
from concurrent.futures import ThreadPoolExecutor

rev = "c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e"
base = f"https://raw.githubusercontent.com/sgossner/VCSL/{rev}/"
folder = Path(__file__).resolve().parents[3] / "animation/out/vcsl"
folder.mkdir(parents=True, exist_ok=True)
tree = json.load(
    urllib.request.urlopen(
        f"https://api.github.com/repos/sgossner/VCSL/git/trees/{rev}?recursive=1"
    )
)["tree"]
groups = [
    "Marimba",
    "Woodblock",
    "Cajon",
    "Claves",
    "Ratchet",
    "Shaker, Small",
    "Finger Cymbals",
    "Anvil",
    "Slapstick",
    "Cabasa",
    "Glockenspiel",
    "Bongos",
    "Triangles",
    "Guiro",
    "Hand Chimes",
    "Frame Drum",
    "Vibraslap",
    "Cowbells",
    "Balafon",
    "Agogo Bells",
    "Tambourine 1",
    "Slit Drum",
    "Xylophone",
    "Brake Drum",
    "Sleigh Bells",
    "Conga",
    "Darbuka",
    "Tom 1",
    "Claps",
    "Bass Drum 1",
    "Shaker, Large",
    "Snare Drum, Modern 1",
]


def fetch(item):
    group, entry = item
    path = entry["path"]
    url = base + quote(path)
    dest = folder / (entry["sha"] + ".wav")
    data = (
        dest.read_bytes()
        if dest.exists()
        else urllib.request.urlopen(url, timeout=45).read()
    )
    digest = hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()
    if digest != entry["sha"] or data[:4] != b"RIFF":
        raise ValueError(path)
    if not dest.exists():
        dest.write_bytes(data)
    return dict(
        group=group,
        file=dest.name,
        source=url,
        name=Path(path).stem,
        license="CC0-1.0",
        creator="Versilian Studios / VCSL",
    )


# Quiet sustained C notes, spaced one octave apart.
items = []
for octave in range(2, 6):
    suffix = f"/Grand Piano, Kawai/Sustains/GPiano_sus_C{octave}_v1_rr1_Player.wav"
    entry = next(e for e in tree if e["path"].endswith(suffix))
    items.append(("Soft Piano", entry))
for group in dict.fromkeys(groups):
    options = [
        e for e in tree if f"/{group}/" in e["path"] and e["path"].endswith(".wav")
    ]
    if group == "Marimba":
        options = [e for e in options if "_med_" in e["path"]]
    else:
        options = sorted(options, key=lambda e: e["size"])[:9]
    items.extend((group, e) for e in options)
with ThreadPoolExecutor(6) as pool:
    records = list(pool.map(fetch, items))
(folder / "index.json").write_text(json.dumps(records, indent=2))
print(len(records))
