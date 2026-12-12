"""Compare matching PNG frames at native resolution and build phone-size review sheets."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

parser = argparse.ArgumentParser()
parser.add_argument("reference", type=Path)
parser.add_argument("candidate", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument("--max-error", type=float, default=0.015)
args = parser.parse_args()
frames = sorted(args.reference.glob("*.png"))
if not frames:
    parser.error("No reference PNGs")
args.output.mkdir(parents=True, exist_ok=True)
report = []
for frame in frames:
    pair = [Image.open(folder / frame.name).convert("RGB")
            for folder in (args.reference, args.candidate)]
    if pair[0].size != pair[1].size:
        parser.error(f"Frame size changed at {frame.name}")
    a, b = [np.asarray(im, dtype=np.float32) / 255 for im in pair]
    diff = np.abs(a-b)
    delta = float(diff.mean())
    gray = b @ np.array([.2126,.7152,.0722])
    h,w = gray.shape
    center = gray[h//4:3*h//4,w//4:3*w//4]
    report.append(dict(frame=frame.name, mae=delta, changed=float((diff.max(2)>.08).mean()),
                       brightness=float(gray.mean()), centralContrast=float(center.std()),
                       exposureDelta=float(b.mean()-a.mean()), review=delta>args.max_error))
    sheet = Image.new("RGB",(810,520),"#201e27")
    draw = ImageDraw.Draw(sheet)
    pair.append(Image.fromarray(np.minimum(diff*1020,255).astype("uint8")))
    for i,(im,label) in enumerate(zip(pair,["Reference","Candidate","Difference ×4"])):
        sheet.paste(im.resize((270,480),Image.Resampling.LANCZOS),(270*i,40))
        draw.text((i*270+12,12),label)
    sheet.save(args.output/(frame.stem+".jpg"),quality=93)
(args.output/"review.json").write_text(json.dumps(report,indent=2))
print(f"{len(report)} frames compared")
raise SystemExit(int(any(r["review"] for r in report)))
