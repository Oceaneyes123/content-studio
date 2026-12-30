#!/usr/bin/env python3
"""Render a deterministic MP4 video (with optional procedural audio bed) from a Three.js scene via Playwright + ffmpeg."""

import argparse
import functools
import http.server
import json
import math
import socketserver
import struct
import subprocess
import sys
import tempfile
import threading
import urllib.parse
import wave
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


def generate_storybook_audio(wav_path: Path, duration: float = 15.0, sample_rate: int = 44100) -> None:
    """Synthesize a cheerful deterministic music bed:
    - 0.0–8.5s: Warm marimba/bell daylight motif in C major
    - 8.2–9.0s: Magical ascending chime glissando + airy shimmer transition at 8.5s
    - 8.5–15.0s: Cozy twinkling music-box night chords + warm resolve chime at 13.0s
    """
    n_samples = int(duration * sample_rate)
    buf = [0.0] * n_samples

    def note_hz(midi: float) -> float:
        return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))

    def add_tone(start_s: float, dur_s: float, freq: float, amp: float, mode: str = "marimba") -> None:
        i0 = int(start_s * sample_rate)
        i1 = min(n_samples, int((start_s + dur_s) * sample_rate))
        two_pi_f = 2.0 * math.pi * freq
        for i in range(i0, i1):
            t = (i - i0) / sample_rate
            if mode == "marimba":
                env = min(1.0, t / 0.008) * math.exp(-t * 5.2)
                sig = math.sin(two_pi_f * t) + 0.28 * math.sin(two_pi_f * 3.0 * t) * math.exp(-t * 14.0)
            elif mode == "musicbox":
                env = min(1.0, t / 0.006) * math.exp(-t * 3.4)
                sig = (
                    0.82 * math.sin(two_pi_f * t)
                    + 0.24 * math.sin(two_pi_f * 2.0 * t) * math.exp(-t * 5.5)
                    + 0.10 * math.sin(two_pi_f * 4.0 * t) * math.exp(-t * 12.0)
                )
            elif mode == "pad":
                attack = min(1.0, t / 0.35)
                release = min(1.0, max(0.0, (dur_s - t) / 0.45))
                env = attack * release
                sig = 0.72 * math.sin(two_pi_f * t) + 0.20 * math.sin(two_pi_f * 2.0 * t)
            else:  # chime
                env = min(1.0, t / 0.004) * math.exp(-t * 2.4)
                sig = math.sin(two_pi_f * t) + 0.32 * math.sin(two_pi_f * 2.756 * t) * math.exp(-t * 6.0)
            buf[i] += amp * env * sig

    # Daylight (0.0–8.4s): cheerful C -> G -> Am -> F marimba arpeggios
    day_chords = [
        (0.0, [60, 64, 67, 72, 67, 64, 72, 76]),
        (2.0, [55, 59, 62, 67, 71, 67, 62, 67]),
        (4.0, [57, 60, 64, 69, 72, 69, 64, 69]),
        (6.0, [53, 57, 60, 65, 69, 67, 64, 60]),
    ]
    for base_t, notes in day_chords:
        # Soft warm bass root
        add_tone(base_t, 1.95, note_hz(notes[0] - 12), 0.10, "pad")
        for idx, m in enumerate(notes):
            nt = base_t + idx * 0.25
            if nt < 8.35:
                add_tone(nt, 0.55, note_hz(m + 12), 0.105, "marimba")

    # Gentle upbeat pop accents matching Beat 1 & Beat 2 word pops
    for pt in [0.3, 1.1, 1.8, 2.6, 4.1, 5.0, 5.9, 6.8, 7.6]:
        add_tone(pt, 0.12, note_hz(84), 0.032, "marimba")

    # Magical transition ascending sparkle glissando (8.2–9.0s)
    gliss = [72, 74, 76, 79, 81, 84, 86, 88, 91, 96]
    for idx, m in enumerate(gliss):
        add_tone(8.18 + idx * 0.055, 0.72, note_hz(m), 0.068, "chime")

    # Soft deterministic shimmer whoosh centered at 8.5s (sum of detuned airy sines)
    w0 = int(8.22 * sample_rate)
    w1 = min(n_samples, int(8.98 * sample_rate))
    for i in range(w0, w1):
        t = (i - w0) / sample_rate
        u = t / 0.76
        env = math.sin(u * math.pi) ** 1.8
        shimmer = (
            math.sin(2 * math.pi * (920 + 700 * u) * t)
            + 0.6 * math.sin(2 * math.pi * (1480 + 980 * u) * t)
            + 0.35 * math.sin(2 * math.pi * (2310 + 1150 * u) * t)
        )
        buf[i] += 0.024 * env * shimmer

    # Cozy Snowy Night (8.55–15.0s): twinkling music-box chords
    night_chords = [
        (8.6, [53, 57, 60, 64]),   # Fmaj7
        (10.1, [55, 59, 62, 67]),  # G
        (11.55, [57, 60, 64, 71]), # Am9
        (13.0, [60, 64, 67, 72]),  # C finale!
    ]
    for base_t, chord in night_chords:
        dur_pad = 1.95 if base_t < 13.0 else 2.0
        for m in chord[:3]:
            add_tone(base_t, dur_pad, note_hz(m), 0.048, "pad")
        for idx, m in enumerate(chord):
            add_tone(base_t + idx * 0.16, 1.45, note_hz(m + 24), 0.068, "musicbox")
        if base_t < 13.0:
            add_tone(base_t + 0.82, 1.15, note_hz(chord[2] + 24), 0.055, "musicbox")
            add_tone(base_t + 1.08, 1.15, note_hz(chord[3] + 24), 0.050, "musicbox")
    # Finale sparkle bell lockup at 13.0s
    for idx, m in enumerate([72, 76, 79, 84, 88, 91]):
        add_tone(13.0 + idx * 0.075, 1.85, note_hz(m), 0.058, "chime")

    # Gentle fade-in (0.12s) and fade-out (0.45s) + soft clip
    fade_in = int(0.12 * sample_rate)
    fade_out = int(0.45 * sample_rate)
    peak = max(abs(x) for x in buf) or 1.0
    norm = min(1.0, 0.86 / peak)

    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for i, sample in enumerate(buf):
            env = 1.0
            if i < fade_in:
                env = i / fade_in
            elif i > n_samples - fade_out:
                env = max(0.0, (n_samples - i) / fade_out)
            val = max(-0.98, min(0.98, sample * norm * env))
            frames.extend(struct.pack("<h", int(val * 32767)))
        wf.writeframes(bytes(frames))


def generate_urban_clay_audio(wav_path: Path, duration: float = 30.0, sample_rate: int = 44100) -> None:
    """Warm deterministic 30s Filipino explainer lo-fi marimba + electric-piano chord bed:
    - 0.0–7.5s: Sunny barangay marimba groove (F -> C -> Dm -> Bb)
    - 7.5s: Subtle warm transition chime into Sponge City cutaway
    - 7.5–15.0s: Thoughtful explainer electric-piano pulses + soft rain shimmer
    - 15.0s: Cozy transition chime into Filipino home dinner
    - 15.0–21.5s: Warm acoustic electric-piano lullaby chords
    - 21.5s: Crisp ascending transition chime into Manila night skyway
    - 21.5–27.5s: Uplifting city-night lo-fi groove
    - 27.5–30.0s: Warm resolve major-9 finale chord & bell tail
    """
    n_samples = int(duration * sample_rate)
    buf = [0.0] * n_samples

    def note_hz(midi: float) -> float:
        return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))

    def add_tone(start_s: float, dur_s: float, freq: float, amp: float, mode: str = "epiano") -> None:
        i0 = int(start_s * sample_rate)
        i1 = min(n_samples, int((start_s + dur_s) * sample_rate))
        if i0 >= n_samples or i1 <= i0:
            return
        two_pi_f = 2.0 * math.pi * freq
        for i in range(max(0, i0), i1):
            t = (i - i0) / sample_rate
            if mode == "marimba":
                env = min(1.0, t / 0.008) * math.exp(-t * 5.6)
                sig = math.sin(two_pi_f * t) + 0.24 * math.sin(two_pi_f * 3.0 * t) * math.exp(-t * 15.0)
            elif mode == "epiano":
                attack = min(1.0, t / 0.025)
                release = min(1.0, max(0.0, (dur_s - t) / 0.38))
                env = attack * release * math.exp(-t * 1.15)
                sig = (
                    0.78 * math.sin(two_pi_f * t)
                    + 0.18 * math.sin(two_pi_f * 2.0 * t) * math.exp(-t * 3.2)
                    + 0.06 * math.sin(two_pi_f * 3.0 * t) * math.exp(-t * 8.0)
                )
            elif mode == "bass":
                attack = min(1.0, t / 0.03)
                release = min(1.0, max(0.0, (dur_s - t) / 0.25))
                env = attack * release * math.exp(-t * 1.6)
                sig = 0.85 * math.sin(two_pi_f * t) + 0.15 * math.sin(two_pi_f * 2.0 * t)
            else:  # chime
                env = min(1.0, t / 0.006) * math.exp(-t * 2.1)
                sig = math.sin(two_pi_f * t) + 0.28 * math.sin(two_pi_f * 2.756 * t) * math.exp(-t * 5.5)
            buf[i] += amp * env * sig

    def add_chime_swipe(center_t: float, notes: list[int], amp: float = 0.052) -> None:
        for idx, m in enumerate(notes):
            add_tone(center_t - 0.12 + idx * 0.06, 0.85, note_hz(m), amp, "chime")

    # Act 1 (0.0–7.5s): Sunny barangay court groove — F -> C -> Dm -> Bb
    act1 = [
        (0.0, [53, 57, 60, 65]),
        (1.875, [48, 52, 55, 60]),
        (3.75, [50, 53, 57, 62]),
        (5.625, [46, 50, 53, 58]),
    ]
    for bt, ch in act1:
        add_tone(bt, 1.85, note_hz(ch[0] - 12), 0.14, "bass")
        for m in ch:
            add_tone(bt, 1.85, note_hz(m), 0.048, "epiano")
        for step in range(6):
            nt = bt + step * 0.3125
            if nt < 7.4:
                m = ch[step % len(ch)] + (12 if step % 2 == 0 else 24)
                add_tone(nt, 0.42, note_hz(m), 0.085 if step % 2 == 0 else 0.06, "marimba")

    # Act 2 (7.5–15.0s): Sponge City explainer — thoughtful Dm7 -> Bbmaj7 -> C -> F
    add_chime_swipe(7.5, [65, 69, 72, 77])
    act2 = [
        (7.5, [50, 53, 57, 60, 64]),
        (9.375, [46, 50, 53, 57, 62]),
        (11.25, [48, 52, 55, 59, 64]),
        (13.125, [53, 57, 60, 64, 67]),
    ]
    for bt, ch in act2:
        add_tone(bt, 1.85, note_hz(ch[0] - 12), 0.13, "bass")
        for m in ch[:4]:
            add_tone(bt, 1.85, note_hz(m), 0.045, "epiano")
        for step in range(4):
            nt = bt + step * 0.468
            if nt < 14.9:
                add_tone(nt, 0.65, note_hz(ch[step % len(ch)] + 12), 0.065, "marimba")

    # Act 3 (15.0–21.5s): Warm cozy Filipino family dinner — Bbmaj7 -> Am7 -> Gm7 -> C9
    add_chime_swipe(15.0, [62, 65, 69, 74], 0.045)
    act3 = [
        (15.0, [46, 50, 53, 57]),
        (16.625, [45, 48, 52, 55]),
        (18.25, [43, 46, 50, 53]),
        (19.875, [48, 52, 55, 58, 62]),
    ]
    for bt, ch in act3:
        add_tone(bt, 1.65, note_hz(ch[0] - 12), 0.12, "bass")
        for idx, m in enumerate(ch[:4]):
            add_tone(bt + idx * 0.04, 1.65, note_hz(m), 0.052, "epiano")
        add_tone(bt + 0.55, 0.72, note_hz(ch[2] + 12), 0.055, "marimba")
        add_tone(bt + 1.1, 0.65, note_hz(ch[1] + 24), 0.042, "marimba")

    # Act 4 (21.5–27.5s): Manila Skyway night lo-fi lift — Dm9 -> Gm9 -> Bbmaj7 -> C11
    add_chime_swipe(21.5, [60, 65, 69, 72, 76], 0.054)
    act4 = [
        (21.5, [50, 53, 57, 60, 64]),
        (23.0, [43, 46, 50, 53, 57]),
        (24.5, [46, 50, 53, 57, 62]),
        (26.0, [48, 53, 55, 58, 62]),
    ]
    for bt, ch in act4:
        add_tone(bt, 1.5, note_hz(ch[0] - 12), 0.14, "bass")
        for m in ch[:4]:
            add_tone(bt, 1.5, note_hz(m), 0.048, "epiano")
        for step in range(4):
            nt = bt + step * 0.375
            if nt < 27.4:
                add_tone(nt, 0.45, note_hz(ch[step % len(ch)] + 12), 0.072, "marimba")

    # Finale resolve chord (27.5–30.0s): Warm Fmaj9 lockup + soft chime sparkle
    finale_chord = [41, 53, 57, 60, 64, 67, 72]
    add_tone(27.5, 2.5, note_hz(41), 0.16, "bass")
    for idx, m in enumerate(finale_chord[1:]):
        add_tone(27.5 + idx * 0.045, 2.45, note_hz(m), 0.055, "epiano")
    for idx, m in enumerate([72, 76, 79, 84, 89]):
        add_tone(27.72 + idx * 0.08, 2.15, note_hz(m), 0.048, "chime")

    # Gentle fade-in (0.15s) and fade-out (0.6s) + soft normalization
    fade_in = int(0.15 * sample_rate)
    fade_out = int(0.6 * sample_rate)
    peak = max(abs(x) for x in buf) or 1.0
    norm = min(1.0, 0.85 / peak)

    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for i, sample in enumerate(buf):
            env = 1.0
            if i < fade_in:
                env = i / fade_in
            elif i > n_samples - fade_out:
                env = max(0.0, (n_samples - i) / fade_out)
            val = max(-0.98, min(0.98, sample * norm * env))
            frames.extend(struct.pack("<h", int(val * 32767)))
        wf.writeframes(bytes(frames))


def main() -> int:
    parser = argparse.ArgumentParser(description="Render a deterministic Three.js stickman scene directly to MP4.")
    parser.add_argument("--scene", required=True, help="Scene JS module path relative to repo root or absolute")
    parser.add_argument("--out", required=True, help="Output MP4 file path")
    parser.add_argument("--width", type=int, default=720)
    parser.add_argument("--height", type=int, default=1280)
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--duration", type=float, default=15.0)
    parser.add_argument("--preset", default="shot")
    parser.add_argument("--audio-style", choices=["storybook", "urban-clay"], default="storybook", help="Procedural audio bed style")
    parser.add_argument("--no-audio", action="store_true", help="Skip procedural audio bed muxing")
    args = parser.parse_args()

    script_dir = Path(__file__).resolve().parent
    creator_root = script_dir.parent
    repo_root = creator_root.parent

    scene_path = Path(args.scene)
    if not scene_path.is_absolute():
        cand = (repo_root / scene_path).resolve()
        if not cand.exists():
            cand = (creator_root / scene_path).resolve()
        scene_path = cand
    if not scene_path.exists():
        print(f"ERROR: Scene not found: {scene_path}", file=sys.stderr)
        return 1

    scene_rel = "/" + scene_path.relative_to(repo_root).as_posix()
    out_mp4 = Path(args.out)
    if not out_mp4.is_absolute():
        out_mp4 = (repo_root / out_mp4).resolve()
    out_mp4.parent.mkdir(parents=True, exist_ok=True)

    total_frames = int(round(args.duration * args.fps))
    console_errors: list[str] = []

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_audio = Path(tmpdir) / "bed.wav"
        if not args.no_audio:
            print(f"Generating procedural audio bed ({args.audio_style}, {args.duration:.2f}s)...", flush=True)
            if args.audio_style == "urban-clay":
                generate_urban_clay_audio(tmp_audio, duration=args.duration)
            else:
                generate_storybook_audio(tmp_audio, duration=args.duration)

        ffmpeg_cmd = [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-f",
            "image2pipe",
            "-vcodec",
            "png",
            "-framerate",
            str(args.fps),
            "-i",
            "-",
        ]
        if not args.no_audio:
            ffmpeg_cmd.extend(["-i", str(tmp_audio)])
        ffmpeg_cmd.extend(
            [
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-crf",
                "18",
                "-preset",
                "fast",
            ]
        )
        if not args.no_audio:
            ffmpeg_cmd.extend(["-c:a", "aac", "-b:a", "128k", "-shortest"])
        ffmpeg_cmd.extend(["-movflags", "+faststart", str(out_mp4)])

        server, port = start_static_server(repo_root)
        proc = None
        try:
            harness_url = (
                f"http://127.0.0.1:{port}/stickman-skill-creator/sandbox/preview-harness.html?"
                + urllib.parse.urlencode({"scene": scene_rel, "width": args.width, "height": args.height})
            )
            proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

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
                page.wait_for_function("() => window.__stickmanPreview && window.__stickmanPreview.ready === true", timeout=20000)

                for frame_idx in range(total_frames):
                    t_sec = frame_idx / args.fps
                    page.evaluate(
                        "({ preset, t }) => window.__stickmanPreview.renderAndMeasure(t, preset)",
                        {"preset": args.preset, "t": t_sec},
                    )
                    png_bytes = page.screenshot(type="png")
                    assert proc.stdin is not None
                    proc.stdin.write(png_bytes)
                    if (frame_idx + 1) % 30 == 0 or frame_idx == total_frames - 1:
                        print(f"Rendered frame {frame_idx + 1}/{total_frames} (t={t_sec:.2f}s)", flush=True)

                browser.close()

            if proc.stdin:
                proc.stdin.close()
            stderr_out = proc.stderr.read().decode("utf-8", errors="replace") if proc.stderr else ""
            ret = proc.wait()
            if ret != 0:
                print(f"ERROR: ffmpeg exited {ret}: {stderr_out}", file=sys.stderr)
                return ret
        finally:
            if proc and proc.poll() is None:
                proc.kill()
            server.shutdown()
            server.server_close()

    summary = {
        "ok": len(console_errors) == 0 and out_mp4.exists(),
        "output": str(out_mp4),
        "frames": total_frames,
        "fps": args.fps,
        "duration": args.duration,
        "width": args.width,
        "height": args.height,
        "audio": not args.no_audio,
        "console_errors": console_errors,
    }
    print(json.dumps(summary, indent=2), flush=True)
    return 0 if summary["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
