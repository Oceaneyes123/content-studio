"""FFmpeg clip rendering pipeline: framing, ASS captions, optional denoise, 2-pass loudnorm, NVENC/x264."""

from __future__ import annotations

import hashlib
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


def build_crop_x_expression(
    src_w: int,
    src_h: int,
    crop_w: int,
    framing_data: dict[str, Any] | None,
    framing_mode: str,
    manual_framing: dict[str, Any] | None,
    max_breakpoints: int = 24,
) -> str:
    """Build a piecewise FFmpeg crop x expression respecting every shot cut and trajectory point."""
    max_x = max(0, src_w - crop_w)

    def cx_to_px(cx_norm: float) -> int:
        px = int(round(max(0.0, min(1.0, cx_norm)) * src_w - crop_w / 2.0))
        px = max(0, min(max_x, px))
        return px - (px % 2)

    if framing_mode == "STATIC_MANUAL" and manual_framing and "cropX" in manual_framing:
        return str(cx_to_px(float(manual_framing["cropX"])))

    shots = (framing_data or {}).get("shots") or []
    if not shots:
        return str(cx_to_px(0.5))

    # Build ordered (end_sec, pixel_x) segments across all shots with hard resets at shot cuts.
    intervals: list[tuple[float, int]] = []
    for sh in shots:
        s_end = max(0.0, float(sh.get("endRelMs", 0)) / 1000.0)
        traj = sh.get("trajectory") or []
        if len(traj) <= 1:
            intervals.append((s_end, cx_to_px(float(sh.get("centerXNorm", 0.5)))))
            continue
        # Compress contiguous identical pixel x values within the shot.
        shot_points: list[tuple[float, int]] = []
        for idx, pt in enumerate(traj):
            t_s = max(0.0, float(pt.get("relMs", 0)) / 1000.0)
            px = cx_to_px(float(pt.get("cxNorm", sh.get("centerXNorm", 0.5))))
            end_t = (
                max(t_s + 0.05, float(traj[idx + 1].get("relMs", 0)) / 1000.0)
                if idx + 1 < len(traj)
                else max(t_s + 0.05, s_end)
            )
            if shot_points and shot_points[-1][1] == px:
                shot_points[-1] = (end_t, px)
            else:
                shot_points.append((end_t, px))
        intervals.extend(shot_points)

    if not intervals:
        return str(cx_to_px(0.5))

    # Downsample if very long so FFmpeg expression depth stays shallow.
    while len(intervals) > max_breakpoints:
        step = 2
        intervals = intervals[::step] if intervals[::step][-1] == intervals[-1] else [*intervals[::step], intervals[-1]]

    if len(intervals) == 1:
        return str(intervals[0][1])

    expr = str(intervals[-1][1])
    for end_sec, px in reversed(intervals[:-1]):
        expr = f"if(lt(t\\,{end_sec:.3f})\\,{px}\\,{expr})"
    return expr


def build_video_filter(
    src_w: int,
    src_h: int,
    out_w: int,
    out_h: int,
    framing_mode: str,
    framing_data: dict[str, Any] | None,
    manual_framing: dict[str, Any] | None,
    ass_filename: str | None = None,
    has_watermark: bool = False,
) -> tuple[str, bool]:
    """Build deterministic FFmpeg video filtergraph. Returns (filter_str, uses_filter_complex)."""
    if framing_mode == "CENTER_CARD_16_9":
        bg = f"scale={out_w}:{out_h}:force_original_aspect_ratio=increase,crop={out_w}:{out_h},boxblur=20:5,eq=brightness=-0.22"
        fg = f"scale={out_w}:-2:flags=lanczos"
        base = f"[0:v]split[bg][fg];[bg]{bg}[bg2];[fg]{fg}[fg2];[bg2][fg2]overlay=(W-w)/2:(H-h)/2,setsar=1"
        if ass_filename:
            base += f",ass={ass_filename}"
        if has_watermark:
            base += "[vbase];[1:v]scale=w=min(iw\\,180):h=-1[wm];[vbase][wm]overlay=W-w-36:36[vout]"
        else:
            base += "[vout]"
        return base, True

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
            f"[0:v]split[top][bot];"
            f"[top]crop={tw}:{th}:{tx}:{ty},scale={out_w}:{half_h}:flags=lanczos,setsar=1[t2];"
            f"[bot]crop={bw}:{bh}:{bx}:{by},scale={out_w}:{half_h}:flags=lanczos,setsar=1[b2];"
            f"[t2][b2]vstack=inputs=2"
        )
        if ass_filename:
            base += f",ass={ass_filename}"
        if has_watermark:
            base += "[vbase];[1:v]scale=w=min(iw\\,180):h=-1[wm];[vbase][wm]overlay=W-w-36:36[vout]"
        else:
            base += "[vout]"
        return base, True

    _, cy, cw, ch = compute_crop_rect(src_w, src_h, 0.5, out_w / float(max(1, out_h)))
    x_expr = build_crop_x_expression(src_w, src_h, cw, framing_data, framing_mode, manual_framing)
    parts = [f"crop={cw}:{ch}:'{x_expr}':{cy}", f"scale={out_w}:{out_h}:flags=lanczos", "setsar=1"]
    if ass_filename:
        parts.append(f"ass={ass_filename}")
    if has_watermark:
        chain = ",".join(parts)
        return f"[0:v]{chain}[vbase];[1:v]scale=w=min(iw\\,180):h=-1[wm];[vbase][wm]overlay=W-w-36:36[vout]", True
    return ",".join(parts), False


def render_clip(
    source_video_path: str | Path,
    output_path: str | Path,
    start_ms: int,
    end_ms: int,
    *,
    words_json_path: str | Path | None = None,
    words_sha256: str | None = None,
    framing_data_path: str | Path | None = None,
    framing_mode: str = "AUTO_ACTIVE_SPEAKER",
    manual_framing_json: dict[str, Any] | None = None,
    segments_json: Any = None,
    caption_template: str = "hormozi-pop",
    caption_overrides_json: dict[str, str] | None = None,
    hook_banner_text: str = "",
    denoise_audio: bool = False,
    target_lufs: float = -14.0,
    watermark_asset_path: str | Path | None = None,
    is_preview: bool = False,
    ffmpeg_bin: str = "ffmpeg",
) -> dict[str, Any]:
    src = Path(source_video_path)
    dst = Path(output_path)
    ensure_dir(dst.parent)

    words: list[dict[str, Any]] = []
    if words_sha256 is not None:
        if not words_json_path or not re.fullmatch(r"[0-9a-f]{64}", words_sha256):
            raise RuntimeError("Final render requires a reviewed transcript identity. Review and queue the clip again.")
        with Path(words_json_path).open("rb") as transcript:
            raw = transcript.read(40_000_001)
        if len(raw) > 40_000_000 or hashlib.sha256(raw).hexdigest() != words_sha256:
            raise RuntimeError("Final render transcript changed after review. Restore the pinned transcript and review again.")
        words = json.loads(raw)["words"]
    elif words_json_path and Path(words_json_path).is_file():
        words = json.loads(Path(words_json_path).read_text(encoding="utf-8")).get("words", [])

    wm_path: Path | None = None
    if watermark_asset_path and str(watermark_asset_path).strip():
        candidate_wm = Path(watermark_asset_path)
        if not candidate_wm.is_file():
            raise RuntimeError(f"Configured watermark asset not found: {candidate_wm}")
        wm_path = candidate_wm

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
        # Non-overlapping 8ms fade in/out prevents clicks WITHOUT shrinking audio duration or drifting captions.
        staged_path = tmp_dir / "staged.mkv"
        has_audio = bool(meta["hasAudio"])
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
            ]
            if has_audio:
                cmd_stage += ["-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2"]
            else:
                cmd_stage += ["-an"]
            cmd_stage.append(str(staged_path))
        else:
            fc_parts: list[str] = []
            for idx, s in enumerate(segments):
                t0 = s["inMs"] / 1000.0
                t1 = s["outMs"] / 1000.0
                seg_dur = max(0.02, t1 - t0)
                fade_d = min(0.008, seg_dur / 4.0)
                fc_parts.append(f"[0:v]trim=start={t0:.3f}:end={t1:.3f},setpts=PTS-STARTPTS[v{idx}]")
                if has_audio:
                    fade_out_st = max(0.0, seg_dur - fade_d)
                    fc_parts.append(
                        f"[0:a]atrim=start={t0:.3f}:end={t1:.3f},asetpts=PTS-STARTPTS,"
                        f"afade=t=in:st=0:d={fade_d:.4f},afade=t=out:st={fade_out_st:.4f}:d={fade_d:.4f}[a{idx}]"
                    )
            if has_audio:
                interleaved = "".join(f"[v{i}][a{i}]" for i in range(len(segments)))
                fc_parts.append(f"{interleaved}concat=n={len(segments)}:v=1:a=1[vout][aout]")
            else:
                v_chain = "".join(f"[v{i}]" for i in range(len(segments)))
                fc_parts.append(f"{v_chain}concat=n={len(segments)}:v=1:a=0[vout]")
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
            ]
            if has_audio:
                cmd_stage += ["-map", "[aout]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2"]
            else:
                cmd_stage += ["-an"]
            cmd_stage += [
                "-c:v",
                "libx264",
                "-preset",
                "ultrafast",
                "-crf",
                "16" if not is_preview else "24",
                "-pix_fmt",
                "yuv420p",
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

        # Step 3: Framing + ASS burn-in + optional brand watermark + final encode. Run with cwd=tmp_dir for Windows-safe ass= path.
        v_filter, uses_complex = build_video_filter(
            meta["width"],
            meta["height"],
            out_w,
            out_h,
            framing_mode,
            framing_data,
            manual_framing_json,
            ass_name,
            has_watermark=wm_path is not None,
        )
        final_tmp = tmp_dir / "final.mp4"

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
            if wm_path is not None:
                cmd += ["-i", str(wm_path)]
            if uses_complex:
                cmd += ["-filter_complex", v_filter, "-map", "[vout]"]
                if has_audio:
                    cmd += ["-map", "0:a:0"]
            else:
                cmd += ["-vf", v_filter]
            if has_audio:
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
