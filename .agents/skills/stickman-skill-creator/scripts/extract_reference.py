#!/usr/bin/env python3
"""Extract metadata, sampled keyframes, and a contact sheet from a reference video."""

import argparse
import json
import math
import subprocess
import sys
from pathlib import Path


def probe_video(video_path: Path) -> dict:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_format",
        "-show_streams",
        "-of",
        "json",
        str(video_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    raw = json.loads(res.stdout)
    vstream = next((s for s in raw.get("streams", []) if s.get("codec_type") == "video"), {})
    astream = next((s for s in raw.get("streams", []) if s.get("codec_type") == "audio"), None)
    duration = float(raw.get("format", {}).get("duration") or vstream.get("duration") or 0.0)
    fps_str = vstream.get("avg_frame_rate") or vstream.get("r_frame_rate") or "0/1"
    num, den = (fps_str.split("/") + ["1"])[:2]
    fps = round(float(num) / float(den), 3) if float(den) else 0.0
    width = int(vstream.get("width") or 0)
    height = int(vstream.get("height") or 0)
    return {
        "source": str(video_path.resolve()),
        "width": width,
        "height": height,
        "aspect_ratio": f"{width}:{height}" if width and height else "unknown",
        "orientation": "vertical" if height > width else "landscape",
        "fps": fps,
        "duration_seconds": round(duration, 3),
        "video_codec": vstream.get("codec_name"),
        "has_audio": astream is not None,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract reference frames and contact sheet from a video.")
    parser.add_argument("video", help="Path to local reference video file")
    parser.add_argument("--slug", required=True, help="Short kebab-case name for the target style")
    parser.add_argument("--max-frames", type=int, default=12, help="Number of evenly spaced frames to extract")
    parser.add_argument("--cols", type=int, default=4, help="Columns in contact sheet")
    parser.add_argument("--out-root", default=None, help="Override output root directory")
    args = parser.parse_args()

    video_path = Path(args.video)
    if not video_path.exists():
        print(f"ERROR: Video not found: {video_path}", file=sys.stderr)
        return 1

    base_dir = Path(__file__).resolve().parent.parent
    out_dir = Path(args.out_root) if args.out_root else base_dir / "artifacts" / "references" / args.slug
    frames_dir = out_dir / "frames"
    frames_dir.mkdir(parents=True, exist_ok=True)

    meta = probe_video(video_path)
    (out_dir / "metadata.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")

    duration = max(meta["duration_seconds"], 0.1)
    sample_fps = max(args.max_frames / duration, 0.05)

    # Clear previous frames
    for old in frames_dir.glob("frame_*.png"):
        old.unlink()

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(video_path),
            "-vf",
            f"fps={sample_fps:.6f}",
            "-vframes",
            str(args.max_frames),
            str(frames_dir / "frame_%03d.png"),
        ],
        check=True,
    )

    frames = sorted(frames_dir.glob("frame_*.png"))
    if not frames:
        print("ERROR: No frames extracted.", file=sys.stderr)
        return 1

    cols = max(1, min(args.cols, len(frames)))
    rows = math.ceil(len(frames) / cols)
    scale_w = 360 if meta["orientation"] == "vertical" else 480
    contact_path = out_dir / "contact_sheet.png"

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(frames_dir / "frame_%03d.png"),
            "-vf",
            f"scale={scale_w}:-2,tile={cols}x{rows}:padding=8:margin=8:color=0x111111",
            "-frames:v",
            "1",
            str(contact_path),
        ],
        check=True,
    )

    print(
        json.dumps(
            {
                "status": "ok",
                "output_dir": str(out_dir),
                "contact_sheet": str(contact_path),
                "frame_count": len(frames),
                "metadata": meta,
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
