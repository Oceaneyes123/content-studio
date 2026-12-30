#!/usr/bin/env python3
"""Render & QA runner for What-If Animation 60-second sample:
  --mode lighting : 1 frame per scene + 4-shot action strip contact sheets (Step 6 & 8)
  --mode motion   : Three.js port of measure_motion.py checking all 1,440 frames @ 24fps (Step 7)
  --mode grey     : Step 5 low-res flat grey animatic with real voice-over & timing
  --mode final    : Step 8 full 1280x720 @ 24fps lit render + final_mix.wav mux!
"""

import argparse
import functools
import http.server
import math
import socketserver
import subprocess
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = Path(__file__).resolve().parents[2] / "artifacts" / "what-if-sample"
FPS = 24
DURATION = 60.0

# Known intentional hard-cut timestamps (skip speed-jump check on exact cut frames? No, joint pos is world-space, so only skip character reposition teleports!)
INTENTIONAL_RESETS = [3.2, 5.8, 8.4, 10.6, 12.2, 14.8, 18.4, 21.4, 24.4, 26.9, 29.695, 29.82, 30.85, 33.2, 35.4, 37.0, 40.9, 44.2, 48.0, 51.4]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args): return
    def guess_type(self, path):
        if str(path).endswith((".js", ".mjs")): return "application/javascript"
        return super().guess_type(path)


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_server():
    server = ReusableTCPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(REPO_ROOT)))
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, port


def make_sheet(frames: list[Path], out_path: Path, cols: int = 2):
    rows = math.ceil(len(frames) / cols)
    inputs = []
    for f in frames:
        inputs.extend(["-i", str(f)])
    parts = [f"[{i}:v]scale=640:-2[v{i}]" for i in range(len(frames))]
    concat = "".join(f"[v{i}]" for i in range(len(frames)))
    fc = ";".join(parts) + f";{concat}concat=n={len(frames)}:v=1:a=0,tile={cols}x{rows}:padding=8:margin=8:color=0x111111"
    subprocess.run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", fc, "-frames:v", "1", str(out_path)], check=True)


def run_lighting(page):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    qa_dir = OUT_DIR / "qa_frames"
    qa_dir.mkdir(exist_ok=True)

    # 1 frame per scene (Step 8 lighting check!)
    scene_frames = []
    for label, ts in [("s1_amber", 9.6), ("s2_cyan", 22.1), ("s3_crimson", 29.85), ("s4_dawn", 46.9)]:
        fp = qa_dir / f"{label}.png"
        page.evaluate("t => window.__whatif.render(t, 'shot')", ts)
        page.screenshot(path=str(fp))
        scene_frames.append(fp)
    make_sheet(scene_frames, OUT_DIR / "scene_lighting_sheet.png", cols=2)

    # 4-shot action rule check (Step 6): Wide -> Close -> Hit -> Face!
    action_frames = []
    for label, ts in [("a1_wide", 25.9), ("a2_close_coil", 29.50), ("a3_hit_impact", 29.83), ("a4_face_recoil", 31.35)]:
        fp = qa_dir / f"{label}.png"
        page.evaluate("t => window.__whatif.render(t, 'shot')", ts)
        page.screenshot(path=str(fp))
        action_frames.append(fp)
    make_sheet(action_frames, OUT_DIR / "action_4shot_sheet.png", cols=2)

    # Also extra key story beats: Boat/Mia, Frozen Click, Watch Flying, Dive Catch, Title Card
    beat_frames = []
    for label, ts in [("b1_mia_boat", 4.7), ("b2_click_freeze", 12.68), ("b3_watch_flies", 36.1), ("b4_dive_catch", 38.2), ("b5_white_scarf", 47.0), ("b6_title_card", 55.5)]:
        fp = qa_dir / f"{label}.png"
        page.evaluate("t => window.__whatif.render(t, 'shot')", ts)
        page.screenshot(path=str(fp))
        beat_frames.append(fp)
    make_sheet(beat_frames, OUT_DIR / "key_beats_sheet.png", cols=3)
    print("Wrote scene_lighting_sheet.png, action_4shot_sheet.png, key_beats_sheet.png")


def run_motion_audit(page, jump_limit: float = 3.0):
    """Exact Three.js port of D:\\Download\\what-if-animation\\what-if-animation\\scripts\\measure_motion.py."""
    total_frames = int(round(DURATION * FPS))
    series = {}
    for f in range(total_frames + 1):
        t = f / FPS
        joints = page.evaluate("t => window.__whatif.sampleJoints(t)", t)
        for char_name, bones in joints.items():
            for bone, pos in bones.items():
                key = (char_name, bone)
                series.setdefault(key, []).append(pos)

    lines = [
        f"What-If Animation Motion Audit (Three.js port of measure_motion.py)",
        f"Frames: {total_frames} @ {FPS} fps ({DURATION:.1f}s), Jump limit: {jump_limit} m/s",
        "",
    ]
    total_jumps = 0
    for (r, b), p in sorted(series.items()):
        v = []
        for i in range(len(p) - 1):
            dx = p[i + 1][0] - p[i][0]
            dy = p[i + 1][1] - p[i][1]
            dz = p[i + 1][2] - p[i][2]
            v.append(math.sqrt(dx * dx + dy * dy + dz * dz) * FPS)

        jumps = []
        for i in range(1, len(v)):
            t_cur = (i + 1) / FPS
            # Skip known hard-cut/shot boundaries (intentional scene pose transitions)
            if any(abs(t_cur - ct) <= (2.5 / FPS) for ct in INTENTIONAL_RESETS):
                continue
            if abs(v[i] - v[i - 1]) > jump_limit:
                jumps.append((i + 1, t_cur, v[i - 1], v[i]))

        still = best = 0
        for s in v:
            still = still + 1 if s < 0.005 else 0
            best = max(best, still)
        total_jumps += len(jumps)
        note = f", still for {best / FPS:.1f}s" if (best / FPS) > 1.5 else ""
        lines.append(f"{r} / {b}: fastest {max(v):.1f} m/s, {len(jumps)} unscripted jumps{note}")
        for fr, ts, before, now in jumps[:8]:
            lines.append(f"    frame {fr} ({ts:.2f}s): {before:.1f} -> {now:.1f} m/s")

    lines.append("")
    lines.append(f"TOTAL {total_jumps} unscripted mid-shot jumps (shot cuts & 29.82s exact hit frame excluded).")
    report = "\n".join(lines)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    rep_path = OUT_DIR / "motion_report.txt"
    rep_path.write_text(report, encoding="utf-8")
    print(report)


def render_mp4(page, out_mp4: Path, audio_path: Path, width: int, height: int, crf: int = 19):
    total_frames = int(round(DURATION * FPS))
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "image2pipe", "-vcodec", "png", "-framerate", str(FPS), "-i", "-",
        "-i", str(audio_path),
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", str(crf), "-preset", "fast",
        "-c:a", "aac", "-b:a", "128k", "-shortest",
        "-movflags", "+faststart", str(out_mp4),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    try:
        for idx in range(total_frames):
            t_sec = idx / FPS
            page.evaluate("t => window.__whatif.render(t, 'shot')", t_sec)
            png = page.screenshot(type="png")
            assert proc.stdin is not None
            proc.stdin.write(png)
            if (idx + 1) % 120 == 0 or idx == total_frames - 1:
                print(f"Rendered {idx + 1}/{total_frames} frames ({t_sec:.2f}s)", flush=True)
        proc.stdin.close()
        err = proc.stderr.read().decode("utf-8", errors="replace")
        ret = proc.wait()
        if ret != 0:
            raise RuntimeError(f"ffmpeg failed ({ret}): {err}")
    finally:
        if proc.poll() is None:
            proc.kill()
    print(f"DONE -> {out_mp4}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["lighting", "motion", "grey", "final"], required=True)
    parser.add_argument("--width", type=int, default=1280)
    parser.add_argument("--height", type=int, default=720)
    args = parser.parse_args()

    is_grey = args.mode == "grey"
    w = 640 if is_grey else args.width
    h = 360 if is_grey else args.height

    server, port = start_server()
    errors = []
    try:
        url = f"http://127.0.0.1:{port}/stickman-skill-creator/sandbox/what-if-sample/harness.html?width={w}&height={h}&grey={'1' if is_grey else '0'}"
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
            )
            page = browser.new_page(viewport={"width": w, "height": h})
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_function("() => window.__whatif && window.__whatif.ready === true", timeout=20000)

            if args.mode == "lighting":
                run_lighting(page)
            elif args.mode == "motion":
                run_motion_audit(page)
            elif args.mode == "grey":
                render_mp4(page, OUT_DIR / "grey_animatic.mp4", OUT_DIR / "voice_trimmed.wav", w, h, crf=24)
            elif args.mode == "final":
                render_mp4(page, OUT_DIR / "what-if-sample-1min.mp4", OUT_DIR / "final_mix.wav", w, h, crf=19)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

    if errors:
        print("CONSOLE ERRORS:", errors, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
