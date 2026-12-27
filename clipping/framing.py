"""Shot-aware OpenCV YuNet face detection and active-speaker mouth-motion framing."""

from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
import urllib.request
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from .config import DEFAULT_YUNET_URL, YUNET_MODEL_PATH, ensure_dir
from .ingest import probe_media

YUNET_MODEL_SHA256 = "8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4"


def _sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def ensure_yunet_model(model_path: Path = YUNET_MODEL_PATH, timeout_seconds: int = 15) -> Path | None:
    if model_path.is_file() and model_path.stat().st_size > 100_000:
        if _sha256_bytes(model_path.read_bytes()) == YUNET_MODEL_SHA256:
            return model_path
    try:
        ensure_dir(model_path.parent)
        with urllib.request.urlopen(DEFAULT_YUNET_URL, timeout=timeout_seconds) as resp:
            blob = resp.read()
        if len(blob) <= 100_000:
            return None
        if _sha256_bytes(blob) != YUNET_MODEL_SHA256:
            return None
        tmp = model_path.with_suffix(".onnx.tmp")
        tmp.write_bytes(blob)
        os.replace(tmp, model_path)
        return model_path
    except Exception:
        return None


def detect_shot_cuts(
    video_path: str | Path,
    start_ms: int,
    end_ms: int,
    threshold: float = 12.0,
    ffmpeg_bin: str = "ffmpeg",
) -> list[int]:
    """Detect hard shot-cut timestamps (ms, relative to start_ms) using FFmpeg scdet."""
    duration_sec = max(0.5, (end_ms - start_ms) / 1000.0)
    start_sec = max(0.0, start_ms / 1000.0)
    cmd = [
        ffmpeg_bin,
        "-hide_banner",
        "-ss",
        f"{start_sec:.3f}",
        "-t",
        f"{duration_sec:.3f}",
        "-i",
        str(video_path),
        "-vf",
        f"scdet=threshold={threshold}:sc_pass=0",
        "-f",
        "null",
        "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=max(60, int(duration_sec * 3)), check=False)
    cuts: list[int] = []
    for line in (proc.stderr or "").splitlines():
        if "lavfi.scd.time" in line:
            m = re.search(r"lavfi\.scd\.time:\s*([0-9.]+)", line)
            if m:
                t_ms = int(round(float(m.group(1)) * 1000))
                if 250 < t_ms < (end_ms - start_ms) - 250:
                    if not cuts or t_ms - cuts[-1] >= 400:
                        cuts.append(t_ms)
    return cuts


def smooth_crop_trajectory(
    raw_xs: list[float],
    deadzone: float = 0.06,
    alpha: float = 0.25,
) -> list[float]:
    """Apply horizontal deadzone + EMA smoothing so minor head sway causes zero drift."""
    if not raw_xs:
        return []
    out: list[float] = [max(0.0, min(1.0, float(raw_xs[0])))]
    anchor = out[0]
    for val in raw_xs[1:]:
        v = max(0.0, min(1.0, float(val)))
        if abs(v - anchor) <= deadzone:
            out.append(round(anchor, 4))
        else:
            anchor = anchor + alpha * (v - anchor)
            out.append(round(max(0.0, min(1.0, anchor)), 4))
    return out


def compute_crop_rect(
    src_w: int,
    src_h: int,
    center_x_norm: float,
    target_aspect: float = 9.0 / 16.0,
) -> tuple[int, int, int, int]:
    """Compute pixel (x, y, w, h) crop box inside src_w x src_h preserving target_aspect."""
    if src_w <= 0 or src_h <= 0:
        return (0, 0, 1080, 1920)
    desired_w = min(src_w, int(round(src_h * target_aspect)))
    desired_w = desired_w - (desired_w % 2)
    desired_h = src_h - (src_h % 2)
    if desired_w <= 0:
        desired_w = max(2, src_w - (src_w % 2))
    cx = max(0.0, min(1.0, center_x_norm)) * src_w
    x = int(round(cx - desired_w / 2.0))
    x = max(0, min(src_w - desired_w, x))
    x = x - (x % 2)
    return (x, 0, desired_w, desired_h)


def _iou(box_a: tuple[float, float, float, float], box_b: tuple[float, float, float, float]) -> float:
    ax, ay, aw, ah = box_a
    bx, by, bw, bh = box_b
    ix0 = max(ax, bx)
    iy0 = max(ay, by)
    ix1 = min(ax + aw, bx + bw)
    iy1 = min(ay + ah, by + bh)
    inter = max(0.0, ix1 - ix0) * max(0.0, iy1 - iy0)
    union = aw * ah + bw * bh - inter
    return inter / union if union > 0 else 0.0


def _detect_faces_frame(
    frame_small: np.ndarray,
    detector: Any | None,
    haar: Any | None,
) -> list[dict[str, Any]]:
    h, w = frame_small.shape[:2]
    faces: list[dict[str, Any]] = []
    if detector is not None:
        detector.setInputSize((w, h))
        _, dets = detector.detect(frame_small)
        if dets is not None:
            for d in dets:
                bx, by, bw, bh = float(d[0]), float(d[1]), float(d[2]), float(d[3])
                # Landmarks: right_eye(4,5), left_eye(6,7), nose(8,9), mouth_right(10,11), mouth_left(12,13)
                mr_x, mr_y, ml_x, ml_y = float(d[10]), float(d[11]), float(d[12]), float(d[13])
                faces.append(
                    {
                        "box": (bx, by, bw, bh),
                        "cxNorm": max(0.0, min(1.0, (bx + bw / 2.0) / max(1, w))),
                        "cyNorm": max(0.0, min(1.0, (by + bh / 2.0) / max(1, h))),
                        "mouthBox": (
                            max(0, int(min(mr_x, ml_x) - bw * 0.08)),
                            max(0, int(min(mr_y, ml_y) - bh * 0.08)),
                            max(6, int(abs(ml_x - mr_x) + bw * 0.16)),
                            max(6, int(bh * 0.24)),
                        ),
                    }
                )
        return faces

    if haar is not None:
        gray = cv2.cvtColor(frame_small, cv2.COLOR_BGR2GRAY)
        rects = haar.detectMultiScale(gray, scaleFactor=1.15, minNeighbors=4, minSize=(36, 36))
        for (bx, by, bw, bh) in rects:
            bx_f, by_f, bw_f, bh_f = float(bx), float(by), float(bw), float(bh)
            faces.append(
                {
                    "box": (bx_f, by_f, bw_f, bh_f),
                    "cxNorm": max(0.0, min(1.0, (bx_f + bw_f / 2.0) / max(1, w))),
                    "cyNorm": max(0.0, min(1.0, (by_f + bh_f / 2.0) / max(1, h))),
                    "mouthBox": (
                        max(0, int(bx_f + bw_f * 0.2)),
                        max(0, int(by_f + bh_f * 0.62)),
                        max(6, int(bw_f * 0.6)),
                        max(6, int(bh_f * 0.28)),
                    ),
                }
            )
    return faces


def _is_voiced(rel_ms: int, start_ms: int, words: list[dict[str, Any]]) -> bool:
    abs_ms = start_ms + rel_ms
    for w in words:
        if w["startMs"] <= abs_ms <= w["endMs"]:
            return True
        if w["startMs"] > abs_ms:
            break
    return False


def analyze_clip_framing(
    video_path: str | Path,
    out_json_path: str | Path,
    start_ms: int,
    end_ms: int,
    words_json_path: str | Path | None = None,
    sample_fps: float = 6.0,
    hysteresis_ms: int = 1800,
) -> dict[str, Any]:
    """Partition [start_ms, end_ms] into hard shots and compute smoothed active-speaker crop trajectories."""
    src = Path(video_path)
    meta = probe_media(src)
    src_w, src_h = meta["width"], meta["height"]
    src_fps = meta["fps"] or 30.0
    duration_ms = max(1000, end_ms - start_ms)

    words: list[dict[str, Any]] = []
    if words_json_path and Path(words_json_path).is_file():
        payload = json.loads(Path(words_json_path).read_text(encoding="utf-8"))
        words = [
            w for w in payload.get("words", [])
            if w.get("endMs", 0) >= start_ms and w.get("startMs", 0) <= end_ms
        ]

    cuts = detect_shot_cuts(src, start_ms, end_ms)
    boundaries = [0, *cuts, duration_ms]

    model_file = ensure_yunet_model()
    detector = None
    haar = None
    if model_file is not None and hasattr(cv2, "FaceDetectorYN"):
        try:
            detector = cv2.FaceDetectorYN.create(str(model_file), "", (640, 360), 0.72, 0.3, 50)
        except Exception:
            detector = None
    if detector is None:
        haar_path = Path(cv2.data.haarcascades) / "haarcascade_frontalface_default.xml"
        if haar_path.is_file():
            haar = cv2.CascadeClassifier(str(haar_path))

    cap = cv2.VideoCapture(str(src))
    if not cap.isOpened():
        raise RuntimeError(f"OpenCV could not open source video: {src}")

    frame_step = max(1, int(round(src_fps / sample_fps)))
    shots_out: list[dict[str, Any]] = []
    any_split = False
    total_face_samples = 0
    total_samples = 0

    try:
        for s_idx in range(len(boundaries) - 1):
            s_start_rel = boundaries[s_idx]
            s_end_rel = boundaries[s_idx + 1]
            if s_end_rel <= s_start_rel:
                continue

            tracks: list[dict[str, Any]] = []
            prev_gray: np.ndarray | None = None
            raw_samples: list[dict[str, Any]] = []
            next_track_id = 1

            cap.set(cv2.CAP_PROP_POS_MSEC, float(start_ms + s_start_rel))
            frame_i = 0
            while True:
                rel_ms = int(round(cap.get(cv2.CAP_PROP_POS_MSEC) - start_ms))
                if rel_ms > s_end_rel:
                    break
                ok, frame = cap.read()
                if not ok or frame is None:
                    break
                if frame_i % frame_step != 0:
                    frame_i += 1
                    continue
                frame_i += 1
                total_samples += 1

                fh, fw = frame.shape[:2]
                scale = min(1.0, 640.0 / max(1, fw))
                small = cv2.resize(frame, (int(fw * scale), int(fh * scale))) if scale < 1.0 else frame
                gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
                faces = _detect_faces_frame(small, detector, haar)
                if faces:
                    total_face_samples += 1

                voiced = _is_voiced(max(0, rel_ms), start_ms, words) if words else True
                frame_obs: list[dict[str, Any]] = []

                for f in faces:
                    # Match existing track by IoU or centroid proximity.
                    best_track = None
                    best_score = 0.0
                    for tr in tracks:
                        score = _iou(f["box"], tr["lastBox"])
                        if score < 0.15:
                            dist = abs(f["cxNorm"] - tr["cxNorm"])
                            if dist < 0.12:
                                score = 0.15 + (0.12 - dist)
                        if score > best_score:
                            best_score = score
                            best_track = tr

                    mouth_activity = 0.0
                    if prev_gray is not None and prev_gray.shape == gray.shape:
                        mx, my, mw, mh = f["mouthBox"]
                        bx, by, bw, bh = [int(round(v)) for v in f["box"]]
                        m_prev = prev_gray[my : my + mh, mx : mx + mw]
                        m_curr = gray[my : my + mh, mx : mx + mw]
                        h_prev = prev_gray[max(0, by) : max(1, by + bh), max(0, bx) : max(1, bx + bw)]
                        h_curr = gray[max(0, by) : max(1, by + bh), max(0, bx) : max(1, bx + bw)]
                        if m_prev.size > 0 and m_prev.shape == m_curr.shape:
                            m_diff = float(np.mean(np.abs(m_curr.astype(np.float32) - m_prev.astype(np.float32))))
                            h_diff = (
                                float(np.mean(np.abs(h_curr.astype(np.float32) - h_prev.astype(np.float32))))
                                if h_prev.size > 0 and h_prev.shape == h_curr.shape
                                else 0.0
                            )
                            mouth_activity = max(0.0, m_diff - h_diff * 0.55) if voiced else 0.0

                    if best_track is None:
                        best_track = {
                            "id": next_track_id,
                            "lastBox": f["box"],
                            "cxNorm": f["cxNorm"],
                            "cxHistory": [],
                            "activitySum": 0.0,
                            "count": 0,
                        }
                        tracks.append(best_track)
                        next_track_id += 1
                    else:
                        best_track["lastBox"] = f["box"]
                        best_track["cxNorm"] = f["cxNorm"]
                    best_track["cxHistory"].append(f["cxNorm"])
                    best_track["activitySum"] += mouth_activity
                    best_track["count"] += 1
                    frame_obs.append({"trackId": best_track["id"], "cxNorm": f["cxNorm"], "mouth": mouth_activity})

                raw_samples.append({"relMs": max(0, rel_ms), "obs": frame_obs})
                prev_gray = gray

            # Decide shot layout.
            active_tracks = [t for t in tracks if t["count"] >= 2]
            if not active_tracks:
                shots_out.append(
                    {
                        "shotIndex": s_idx,
                        "startRelMs": s_start_rel,
                        "endRelMs": s_end_rel,
                        "layout": "CENTER_CARD_16_9",
                        "centerXNorm": 0.5,
                        "trajectory": [{"relMs": s_start_rel, "cxNorm": 0.5}],
                        "splitBoxes": None,
                    }
                )
                continue

            # Check for two separated co-active speakers.
            ranked_tracks = sorted(active_tracks, key=lambda t: (-t["activitySum"], -t["count"]))
            split_boxes = None
            layout = "AUTO_ACTIVE_SPEAKER"
            if len(ranked_tracks) >= 2:
                t1, t2 = ranked_tracks[0], ranked_tracks[1]
                x1 = float(np.median(t1["cxHistory"]))
                x2 = float(np.median(t2["cxHistory"]))
                both_active = t1["activitySum"] > 0.5 and t2["activitySum"] > 0.25 * t1["activitySum"]
                if abs(x1 - x2) > 0.32 and both_active:
                    layout = "SPLIT_TWO_SPEAKER"
                    any_split = True
                    left_x, right_x = sorted([x1, x2])
                    split_boxes = {"topCenterX": round(left_x, 4), "bottomCenterX": round(right_x, 4)}

            # Track dominant speaker with hysteresis (no ping-ponging).
            current_tid = ranked_tracks[0]["id"]
            last_switch_ms = -hysteresis_ms
            raw_xs: list[float] = []
            rel_times: list[int] = []
            default_cx = float(np.median(ranked_tracks[0]["cxHistory"]))

            for sample in raw_samples:
                t_ms = sample["relMs"]
                obs = sample["obs"]
                if not obs:
                    raw_xs.append(raw_xs[-1] if raw_xs else default_cx)
                    rel_times.append(t_ms)
                    continue
                by_tid = {o["trackId"]: o for o in obs}
                strongest = max(obs, key=lambda o: o["mouth"])
                if strongest["trackId"] != current_tid and t_ms - last_switch_ms >= hysteresis_ms:
                    cur_mouth = by_tid.get(current_tid, {}).get("mouth", 0.0)
                    if strongest["mouth"] > cur_mouth * 1.4 + 0.6:
                        current_tid = strongest["trackId"]
                        last_switch_ms = t_ms
                chosen = by_tid.get(current_tid, strongest)
                raw_xs.append(float(chosen["cxNorm"]))
                rel_times.append(t_ms)

            smoothed = smooth_crop_trajectory(raw_xs, deadzone=0.06, alpha=0.25)
            median_cx = round(float(np.median(smoothed)) if smoothed else default_cx, 4)
            trajectory = [{"relMs": rel_times[i], "cxNorm": smoothed[i]} for i in range(len(smoothed))]
            shots_out.append(
                {
                    "shotIndex": s_idx,
                    "startRelMs": s_start_rel,
                    "endRelMs": s_end_rel,
                    "layout": layout,
                    "centerXNorm": median_cx,
                    "trajectory": trajectory,
                    "splitBoxes": split_boxes,
                }
            )
    finally:
        cap.release()

    if total_face_samples == 0:
        recommended_mode = "CENTER_CARD_16_9"
    elif any_split:
        recommended_mode = "SPLIT_TWO_SPEAKER"
    else:
        recommended_mode = "AUTO_ACTIVE_SPEAKER"

    result = {
        "sourceWidth": src_w,
        "sourceHeight": src_h,
        "startMs": start_ms,
        "endMs": end_ms,
        "detector": "yunet" if detector is not None else ("haar" if haar is not None else "none"),
        "recommendedFramingMode": recommended_mode,
        "faceCoveragePct": round((total_face_samples / max(1, total_samples)) * 100, 1),
        "shots": shots_out,
    }

    out = Path(out_json_path)
    ensure_dir(out.parent)
    tmp = out.with_suffix(out.suffix + ".tmp")
    tmp.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, out)
    return {
        "framingDataPath": str(out.resolve()),
        "recommendedFramingMode": recommended_mode,
        "shotCount": len(shots_out),
        "faceCoveragePct": result["faceCoveragePct"],
        "detector": result["detector"],
    }
