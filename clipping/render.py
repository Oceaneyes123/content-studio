"""FFmpeg clip rendering pipeline: framing, ASS captions, optional denoise, 2-pass loudnorm, NVENC/x264."""

from __future__ import annotations

import json
import os
import re
import subprocess
import tempfile
from pathlib import Path
from typing import Any

from .captions_ass import build_ass_content, map_words_to_clip_time
from .config import detect_encoder, ensure_dir
from .framing import compute_crop_rect
from .ingest import probe_media, sha256_file


def _parse_loudnorm_json(stderr_text: str) -> dict[str, Any] | None:
    matches = re.findall(r"\{[\s\S]*?\"input_i\"[\s\S]*?\}", stderr_text or "")
    if not matches:
        return None
    try:
        return json.loads(matches[-1])
    except json.JSONDecodeError:
        return None


def _normalize_segments(segments_json: Any, start_ms: int, end_ms: int) -> list[dict[str, int]]:
    if isinstance(segments_json, list):
        segs = []
        for item in segments_json:
            if isinstance(item, dict) and item.get("outMs", 0) > item.get("inMs", 0):
                segs.append({"inMs": int(item["inMs"]), "outMs": int(item["outMs"])})
        if segs:
            return segs
    return [{"inMs": int(start_ms), "outMs": int(end_ms)}]


def _choose_framing_center_x(
    framing_data: dict[str, Any] | None,
    framing_mode: str,
    manual_framing: dict[str, Any] | None,
) -> float:
    if framing_mode == "STATIC_MANUAL" and manual_framing and "cropX" in manual_framing:
        return max(0.0, min(1.0, float(manual_framing["cropX"])))
    if framing_data and framing_data.get("shots"):
        return float(framing_data["shots"][0].get("centerXNorm", 0.5))
    return 0.5


def build_video_filter(
    src_w: int,
    src_h: int,
    out_w: int,
    out_h: int,
    framing_mode: str,
    framing_data: dict[str, Any] | None,
    manual_framing: dict[str, Any] | None,
    ass_filename: str | None = None,
) -> str:
    """Build deterministic FFmpeg video filtergraph for vertical output."""
    if framing_mode == "CENTER_CARD_16_9":
        bg = f"scale={out_w}:{out_h}:force_original_aspect_ratio=increase,crop={out_w}:{out_h},boxblur=20:5,eq=brightness=-0.22"
        fg = f"scale={out_w}:-2:flags=lanczos"
        base = f"split[bg][fg];[bg]{bg}[bg2];[fg]{fg}[fg2];[bg2][fg2]overlay=(W-w)/2:(H-h)/2,setsar=1"
        return f"{base},ass={ass_filename}" if ass_filename else base

    if framing_mode == "SPLIT_TWO_SPEAKER":
        half_h = out_h // 2
        top_cx = 0.28
        bot_cx = 0.72
        if framing_data and framing_data.get("shots"):
            for sh in framing_data["shots"]:
                if sh.get("splitBoxes"):
                    top_cx = float(sh["splitBoxes"].get("topCenterX", top_cx))
                    bot_cx = float(sh["splitBoxes"].get("bottomCenterX", bot_cx))
                    break
        target_aspect = out_w / float(max(1, half_h))
        tx, ty, tw, th = compute_crop_rect(src_w, src_h, top_cx, target_aspect)
        bx, by, bw, bh = compute_crop_rect(src_w, src_h, bot_cx, target_aspect)
        base = (
            f"split[top][bot];"
            f"[top]crop={tw}:{th}:{tx}:{ty},scale={out_w}:{half_h}:flags=lanczos,setsar=1[t2];"
            f"[bot]crop={bw}:{bh}:{bx}:{by},scale={out_w}:{half_h}:flags=lanczos,setsar=1[b2];"
            f"[t2][b2]vstack=inputs=2"
        )
        return f"{base},ass={ass_filename}" if ass_filename else base

    center_x = _choose_framing_center_x(framing_data, framing_mode, manual_framing)
    cx, cy, cw, ch = compute_crop_rect(src_w, src_h, center_x, out_w / float(max(1, out_h)))
    parts = [f"crop={cw}:{ch}:{cx}:{cy}", f"scale={out_w}:{out_h}:flags=lanczos", "setsar=1"]
    if ass_filename:
        parts.append(f"ass={ass_filename}")
    return ",".join(parts)


def render_clip(
    source_video_path: str | Path,
    output_path: str | Path,
    start_ms: int,
    end_ms: int,
    *,
    words_json_path: str | Path | None = None,
    framing_data_path: str | Path | None = None,
    framing_mode: str = "AUTO_ACTIVE_SPEAKER",
    manual_framing_json: dict[str, Any] | None = None,
    segments_json: Any = None,
    caption_template: str = "hormozi-pop",
    caption_overrides_json: dict[str, str] | None = None,
    hook_banner_text: str = "",
    denoise_audio: bool = False,
    target_lufs: float = -14.0,
    is_preview: bool = False,
    ffmpeg_bin: str = "ffmpeg",
) -> dict[str, Any]:
    src = Path(source_video_path)
    dst = Path(output_path)
    ensure_dir(dst.parent)

    meta = probe_media(src)
    if not meta["hasVideo"]:
        raise RuntimeError("Source video has no video stream.")
    segments = _normalize_segments(segments_json, start_ms, end_ms)
    total_dur_sec = sum((s["outMs"] - s["inMs"]) / 1000.0 for s in segments)
    timeout_s = max(90, int(total_dur_sec * 5) + 60)

    out_w, out_h = (540, 960) if is_preview else (1080, 1920)
    framing_data = None
    if framing_data_path and Path(framing_data_path).is_file():
        framing_data = json.loads(Path(framing_data_path).read_text(encoding="utf-8"))

    words: list[dict[str, Any]] = []
    if words_json_path and Path(words_json_path).is_file():
        w_payload = json.loads(Path(words_json_path).read_text(encoding="utf-8"))
        words = w_payload.get("words", [])
    clip_words = map_words_to_clip_time(words, segments, caption_overrides_json or {})

    encoder = detect_encoder(ffmpeg_bin)
    if is_preview:
        encoder = "libx264"

    with tempfile.TemporaryDirectory(prefix="clipping_render_") as tmp_str:
        tmp_dir = Path(tmp_str)
        ass_name: str | None = None
        if clip_words or hook_banner_text.strip():
            ass_name = "overlay.ass"
            ass_content = build_ass_content(
                clip_words,
                template_id=caption_template,
                hook_banner_text=hook_banner_text,
            )
            (tmp_dir / ass_name).write_text(ass_content, encoding="utf-8")

        # Step 1: Trim/concat segments to temp master with PCM audio for clean 2-pass loudnorm.
        staged_path = tmp_dir / "staged.mkv"
        if len(segments) == 1:
            s0 = segments[0]
            cmd_stage = [
                ffmpeg_bin,
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-ss",
                f"{s0['inMs'] / 1000.0:.3f}",
                "-t",
                f"{(s0['outMs'] - s0['inMs']) / 1000.0:.3f}",
                "-i",
                str(src),
                "-c:v",
                "libx264",
                "-preset",
                "ultrafast",
                "-crf",
                "16" if not is_preview else "24",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "pcm_s16le",
                "-ar",
                "48000",
                "-ac",
                "2",
                str(staged_path),
            ]
        else:
            fc_parts: list[str] = []
            for idx, s in enumerate(segments):
                t0 = s["inMs"] / 1000.0
                t1 = s["outMs"] / 1000.0
                fc_parts.append(f"[0:v]trim=start={t0:.3f}:end={t1:.3f},setpts=PTS-STARTPTS[v{idx}]")
                fc_parts.append(f"[0:a]atrim=start={t0:.3f}:end={t1:.3f},asetpts=PTS-STARTPTS[a{idx}]")
            v_chain = "".join(f"[v{i}]" for i in range(len(segments)))
            fc_parts.append(f"{v_chain}concat=n={len(segments)}:v=1:a=0[vout]")
            prev_a = "[a0]"
            for i in range(1, len(segments)):
                next_a = f"[ac{i}]"
                fc_parts.append(f"{prev_a}[a{i}]acrossfade=d=0.015:c1=tri:c2=tri{next_a}")
                prev_a = next_a
            cmd_stage = [
                ffmpeg_bin,
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-i",
                str(src),
                "-filter_complex",
                ";".join(fc_parts),
                "-map",
                "[vout]",
                "-map",
                prev_a,
                "-c:v",
                "libx264",
                "-preset",
                "ultrafast",
                "-crf",
                "16" if not is_preview else "24",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "pcm_s16le",
                "-ar",
                "48000",
                "-ac",
                "2",
                str(staged_path),
            ]

        proc = subprocess.run(cmd_stage, cwd=str(tmp_dir), capture_output=True, text=True, timeout=timeout_s, check=False)
        if proc.returncode != 0:
            raise RuntimeError(f"Segment staging failed: {proc.stderr.strip()}")

        # Step 2: Optional gentle denoise + 2-pass linear EBU R128 loudnorm.
        audio_pre = "highpass=f=70,afftdn=nr=10:nf=-45:tn=1" if denoise_audio else "anull"
        loudnorm_filter = audio_pre
        if meta["hasAudio"]:
            measure = subprocess.run(
                [
                    ffmpeg_bin,
                    "-hide_banner",
                    "-i",
                    str(staged_path),
                    "-vn",
                    "-af",
                    f"{audio_pre},loudnorm=I={target_lufs}:TP=-1.5:LRA=11:print_format=json",
                    "-f",
                    "null",
                    "-",
                ],
                cwd=str(tmp_dir),
                capture_output=True,
                text=True,
                timeout=timeout_s,
                check=False,
            )
            stats = _parse_loudnorm_json(measure.stderr)
            if stats:
                try:
                    in_i = float(stats["input_i"])
                    if in_i > -70.0:
                        loudnorm_filter = (
                            f"{audio_pre},"
                            f"loudnorm=I={target_lufs}:TP=-1.5:LRA=11:"
                            f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
                            f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
                            f"offset={stats['target_offset']}:linear=true"
                        )
                except (KeyError, ValueError):
                    pass

        # Step 3: Framing + ASS burn-in + final encode. Run with cwd=tmp_dir for Windows-safe ass= path.
        v_filter = build_video_filter(
            meta["width"],
            meta["height"],
            out_w,
            out_h,
            framing_mode,
            framing_data,
            manual_framing_json,
            ass_name,
        )
        final_tmp = tmp_dir / "final.mp4"
        uses_complex = ";" in v_filter

        def run_encode(chosen_encoder: str) -> subprocess.CompletedProcess[str]:
            enc_args = (
                ["-c:v", "h264_nvenc", "-preset", "p5", "-rc", "vbr", "-cq", "19", "-b:v", "0", "-pix_fmt", "yuv420p"]
                if chosen_encoder == "h264_nvenc"
                else [
                    "-c:v",
                    "libx264",
                    "-preset",
                    "veryfast" if is_preview else "medium",
                    "-crf",
                    "27" if is_preview else "18",
                    "-pix_fmt",
                    "yuv420p",
                ]
            )
            cmd = [ffmpeg_bin, "-y", "-hide_banner", "-loglevel", "error", "-i", str(staged_path)]
            if uses_complex:
                cmd += ["-filter_complex", v_filter]
            else:
                cmd += ["-vf", v_filter]
            if meta["hasAudio"]:
                cmd += ["-af", loudnorm_filter, "-c:a", "aac", "-b:a", "128k" if is_preview else "192k", "-ar", "48000"]
            else:
                cmd += ["-an"]
            cmd += [*enc_args, "-movflags", "+faststart", str(final_tmp)]
            return subprocess.run(cmd, cwd=str(tmp_dir), capture_output=True, text=True, timeout=timeout_s, check=False)

        enc_proc = run_encode(encoder)
        used_encoder = encoder
        if enc_proc.returncode != 0 and encoder == "h264_nvenc":
            enc_proc = run_encode("libx264")
            used_encoder = "libx264"
        if enc_proc.returncode != 0:
            raise RuntimeError(f"FFmpeg render failed: {enc_proc.stderr.strip()}")

        out_meta = probe_media(final_tmp)
        if not out_meta["hasVideo"]:
            raise RuntimeError("Rendered output is missing video stream.")
        file_hash = sha256_file(final_tmp)
        os.replace(final_tmp, dst)

    return {
        "outputPath": str(dst.resolve()),
        "sha256": file_hash,
        "durationMs": out_meta["durationMs"],
        "width": out_meta["width"],
        "height": out_meta["height"],
        "encoder": used_encoder,
        "sizeBytes": out_meta["fileSizeBytes"],
    }
