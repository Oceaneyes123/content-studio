#!/usr/bin/env python3
"""Render deterministic multi-angle and timeline previews of a Three.js stickman scene via Playwright."""

import argparse
import functools
import http.server
import json
import math
import socketserver
import subprocess
import sys
import threading
import urllib.parse
from pathlib import Path

from playwright.sync_api import sync_playwright


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def guess_type(self, path):
        if str(path).endswith(".js") or str(path).endswith(".mjs"):
            return "application/javascript"
        return super().guess_type(path)


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_static_server(root_dir: Path) -> tuple[ReusableTCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(root_dir))
    server = ReusableTCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def build_contact_sheet(frames: list[Path], out_path: Path, cols: int = 4) -> None:
    if not frames:
        return
    cols = max(1, min(cols, len(frames)))
    rows = math.ceil(len(frames) / cols)
    list_file = out_path.parent / "_frames.txt"
    inputs = []
    for frame in frames:
        inputs.extend(["-i", str(frame)])
    # Use ffmpeg concat/tile via ordered numbered symlinks or sequential input filter
    filter_parts = [f"[{i}:v]scale=360:-2[v{i}]" for i in range(len(frames))]
    concat_in = "".join(f"[v{i}]" for i in range(len(frames)))
    filter_complex = ";".join(filter_parts) + f";{concat_in}concat=n={len(frames)}:v=1:a=0,tile={cols}x{rows}:padding=8:margin=8:color=0x111111"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            *inputs,
            "-filter_complex",
            filter_complex,
            "-frames:v",
            "1",
            str(out_path),
        ],
        check=True,
    )
    if list_file.exists():
        list_file.unlink()


def main() -> int:
    parser = argparse.ArgumentParser(description="Render Three.js stickman preview frames with headless Playwright.")
    parser.add_argument("--scene", required=True, help="Path to scene JS module relative to repo root or absolute")
    parser.add_argument("--out", required=True, help="Output directory for PNG frames, contact sheet, and report.json")
    parser.add_argument("--width", type=int, default=540, help="Viewport/render width")
    parser.add_argument("--height", type=int, default=960, help="Viewport/render height")
    parser.add_argument("--times", default="0,0.75,1.5,2.25", help="Comma-separated timestamps in seconds for 'shot' preset")
    parser.add_argument("--presets", default="front,three-quarter,side,shot", help="Comma-separated camera presets at t=0")
    args = parser.parse_args()

    script_dir = Path(__file__).resolve().parent
    creator_root = script_dir.parent
    repo_root = creator_root.parent

    scene_path = Path(args.scene)
    if not scene_path.is_absolute():
        candidate = (repo_root / scene_path).resolve()
        if not candidate.exists():
            candidate = (creator_root / scene_path).resolve()
        scene_path = candidate

    if not scene_path.exists():
        print(f"ERROR: Scene module not found: {scene_path}", file=sys.stderr)
        return 1

    try:
        scene_rel = "/" + scene_path.relative_to(repo_root).as_posix()
    except ValueError:
        print(f"ERROR: Scene must live inside repo root ({repo_root}): {scene_path}", file=sys.stderr)
        return 1

    out_dir = Path(args.out)
    if not out_dir.is_absolute():
        out_dir = (repo_root / out_dir).resolve()
    frames_dir = out_dir / "frames"
    frames_dir.mkdir(parents=True, exist_ok=True)
    for old in frames_dir.glob("*.png"):
        old.unlink()

    presets = [p.strip() for p in args.presets.split(",") if p.strip()]
    times = [float(t.strip()) for t in args.times.split(",") if t.strip()]

    server, port = start_static_server(repo_root)
    console_errors: list[str] = []
    frame_reports: list[dict] = []
    captured_paths: list[Path] = []

    try:
        harness_url = (
            f"http://127.0.0.1:{port}/stickman-skill-creator/sandbox/preview-harness.html?"
            + urllib.parse.urlencode({"scene": scene_rel, "width": args.width, "height": args.height})
        )
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                ],
            )
            page = browser.new_page(viewport={"width": args.width, "height": args.height})
            page.on("pageerror", lambda err: console_errors.append(f"pageerror: {err}"))
            page.on(
                "console",
                lambda msg: console_errors.append(f"console.{msg.type}: {msg.text}")
                if msg.type == "error"
                else None,
            )

            page.goto(harness_url, wait_until="networkidle", timeout=30000)
            page.wait_for_function("() => window.__stickmanPreview && window.__stickmanPreview.ready === true", timeout=15000)

            shot_plan = [(preset, 0.0, f"preset_{preset}") for preset in presets] + [
                ("shot", t, f"time_{t:.2f}s".replace(".", "_")) for t in times
            ]

            for idx, (preset, t_sec, label) in enumerate(shot_plan, start=1):
                stats = page.evaluate(
                    "({ preset, t }) => window.__stickmanPreview.renderAndMeasure(t, preset)",
                    {"preset": preset, "t": t_sec},
                )
                frame_path = frames_dir / f"{idx:02d}_{label}.png"
                page.screenshot(path=str(frame_path))
                captured_paths.append(frame_path)
                frame_reports.append(
                    {
                        "file": frame_path.name,
                        "preset": preset,
                        "t": t_sec,
                        "non_blank_ratio": stats.get("nonBlankRatio", 0.0),
                        "avg_luma": stats.get("avgLuma", 0.0),
                    }
                )

            browser.close()
    finally:
        server.shutdown()
        server.server_close()

    contact_sheet = out_dir / "contact_sheet.png"
    build_contact_sheet(captured_paths, contact_sheet, cols=4)

    min_non_blank = min((f["non_blank_ratio"] for f in frame_reports), default=0.0)
    report = {
        "ok": len(console_errors) == 0 and min_non_blank > 0.01,
        "scene": scene_rel,
        "width": args.width,
        "height": args.height,
        "frame_count": len(frame_reports),
        "console_errors": console_errors,
        "min_non_blank_ratio": round(min_non_blank, 4),
        "contact_sheet": str(contact_sheet),
        "frames": frame_reports,
    }
    (out_dir / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
