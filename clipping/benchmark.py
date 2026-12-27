"""Local benchmark harness for RTF, VRAM ceiling, framing, and caption quality."""

from __future__ import annotations

import argparse
import json
import subprocess
import tempfile
import time
from pathlib import Path
from typing import Any

from .captions_ass import SAFE_MARGIN_R, SAFE_MARGIN_V, build_ass_content
from .config import doctor_report
from .framing import analyze_clip_framing
from .ingest import probe_media
from .render import render_clip


def _query_vram_used_mb() -> int | None:
    try:
        proc = subprocess.run(
            ["nvidia-smi", "--query-gpu=memory.used", "--format=csv,noheader,nounits"],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        if proc.returncode == 0 and proc.stdout.strip():
            return int(float(proc.stdout.strip().splitlines()[0]))
    except Exception:
        pass
    return None


def run_synthetic_benchmark(duration_sec: int = 15) -> dict[str, Any]:
    report: dict[str, Any] = {"doctor": doctor_report(), "steps": {}}
    with tempfile.TemporaryDirectory(prefix="clipping_bench_") as tmp_str:
        tmp = Path(tmp_str)
        src = tmp / "synthetic_16_9.mp4"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-f",
                "lavfi",
                "-i",
                f"testsrc2=size=1280x720:rate=30:duration={duration_sec}",
                "-f",
                "lavfi",
                "-i",
                f"sine=frequency=440:duration={duration_sec}",
                "-c:v",
                "libx264",
                "-preset",
                "ultrafast",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
                "-shortest",
                str(src),
            ],
            check=True,
            timeout=60,
        )
        meta = probe_media(src)
        report["source"] = meta

        # Framing benchmark.
        t0 = time.perf_counter()
        framing = analyze_clip_framing(src, tmp / "framing.json", 0, duration_sec * 1000)
        t_framing = time.perf_counter() - t0
        report["steps"]["framing"] = {
            "seconds": round(t_framing, 3),
            "rtf": round(t_framing / duration_sec, 3),
            "result": framing,
        }

        # Caption safe-zone check.
        words_file = tmp / "words.json"
        words = [
            {"index": i, "word": tok, "startMs": i * 350, "endMs": i * 350 + 300}
            for i, tok in enumerate(["Here", "is", "the", "biggest", "mistake", "creators", "make", "today."])
        ]
        words_file.write_text(json.dumps({"words": words}), encoding="utf-8")
        ass = build_ass_content(words)
        report["steps"]["captions"] = {
            "marginVOk": f",{SAFE_MARGIN_V},1" in ass,
            "marginROk": f",{SAFE_MARGIN_R}," in ass,
        }

        # Render benchmark.
        t1 = time.perf_counter()
        vram_before = _query_vram_used_mb()
        rendered = render_clip(
            src,
            tmp / "final.mp4",
            0,
            duration_sec * 1000,
            words_json_path=words_file,
            framing_data_path=framing["framingDataPath"],
            framing_mode=framing["recommendedFramingMode"],
            is_preview=False,
        )
        t_render = time.perf_counter() - t1
        vram_after = _query_vram_used_mb()
        report["steps"]["render_final_1080p"] = {
            "seconds": round(t_render, 3),
            "rtf": round(t_render / duration_sec, 3),
            "vramBeforeMb": vram_before,
            "vramAfterMb": vram_after,
            "output": rendered,
        }

    return report


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Clipping Studio benchmark harness")
    parser.add_argument("--suite", default="synthetic", choices=["synthetic"])
    parser.add_argument("--duration", type=int, default=15)
    args = parser.parse_args(argv)
    print(json.dumps(run_synthetic_benchmark(args.duration), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
