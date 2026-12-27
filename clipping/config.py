"""Runtime configuration, CUDA DLL probing, and safe path containment."""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

PACKAGE_ROOT = Path(__file__).resolve().parent
MODELS_DIR = PACKAGE_ROOT / "models"
YUNET_MODEL_PATH = MODELS_DIR / "face_detection_yunet_2023mar.onnx"
DEFAULT_YUNET_URL = (
    "https://github.com/opencv/opencv_zoo/raw/main/models/"
    "face_detection_yunet/face_detection_yunet_2023mar.onnx"
)


def is_within(root: Path, target: Path) -> bool:
    try:
        resolved_root = root.resolve()
        resolved_target = target.resolve()
        resolved_target.relative_to(resolved_root)
        return True
    except ValueError:
        return False


def ensure_dir(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    return path


def sanitize_log_text(text: str) -> str:
    text = re.sub(r"[A-Za-z]:\\Users\\[^\\\s]+", "[USER_DIR]", text, flags=re.IGNORECASE)
    text = re.sub(r"/Users/[^/\s]+", "[USER_DIR]", text)
    text = re.sub(r"/home/[^/\s]+", "[USER_DIR]", text)
    text = re.sub(r"Bearer\s+[A-Za-z0-9._~+/=-]+", "Bearer [REDACTED]", text, flags=re.IGNORECASE)
    text = re.sub(r"((?:api[_-]?key|token|secret)=)[^&\s]+", r"\1[REDACTED]", text, flags=re.IGNORECASE)
    return text


def add_nvidia_dll_directories() -> list[str]:
    """On Windows, register installed nvidia.* pip wheel bin dirs so ctranslate2 finds cuBLAS/cuDNN."""
    added: list[str] = []
    if sys.platform != "win32" or not hasattr(os, "add_dll_directory"):
        return added
    for pkg_name in ("nvidia.cublas", "nvidia.cudnn", "nvidia.cuda_runtime"):
        try:
            mod = __import__(pkg_name, fromlist=["__path__"])
            for p in getattr(mod, "__path__", []):
                bin_dir = Path(p) / "bin"
                if bin_dir.is_dir():
                    os.add_dll_directory(str(bin_dir))
                    added.append(str(bin_dir))
        except Exception:
            continue
    return added


def detect_encoder(ffmpeg_bin: str = "ffmpeg") -> str:
    """Return h264_nvenc if available and working, otherwise libx264."""
    try:
        proc = subprocess.run(
            [ffmpeg_bin, "-hide_banner", "-encoders"],
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )
        if "h264_nvenc" in proc.stdout:
            test = subprocess.run(
                [
                    ffmpeg_bin,
                    "-y",
                    "-hide_banner",
                    "-loglevel",
                    "error",
                    "-f",
                    "lavfi",
                    "-i",
                    "color=c=black:s=256x256:d=0.1",
                    "-c:v",
                    "h264_nvenc",
                    "-f",
                    "null",
                    "-",
                ],
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )
            if test.returncode == 0:
                return "h264_nvenc"
    except Exception:
        pass
    return "libx264"


def probe_gpu_status() -> dict[str, Any]:
    dll_dirs = add_nvidia_dll_directories()
    cuda_count = 0
    ct2_version = "unavailable"
    try:
        import ctranslate2

        ct2_version = getattr(ctranslate2, "__version__", "unknown")
        cuda_count = int(ctranslate2.get_cuda_device_count())
    except Exception:
        pass

    vram_total_mb: int | None = None
    vram_free_mb: int | None = None
    gpu_name: str | None = None
    if shutil.which("nvidia-smi"):
        try:
            proc = subprocess.run(
                [
                    "nvidia-smi",
                    "--query-gpu=name,memory.total,memory.free",
                    "--format=csv,noheader,nounits",
                ],
                capture_output=True,
                text=True,
                timeout=8,
                check=False,
            )
            if proc.returncode == 0 and proc.stdout.strip():
                parts = [p.strip() for p in proc.stdout.strip().splitlines()[0].split(",")]
                if len(parts) >= 3:
                    gpu_name = parts[0]
                    vram_total_mb = int(float(parts[1]))
                    vram_free_mb = int(float(parts[2]))
        except Exception:
            pass

    return {
        "cudaDeviceCount": cuda_count,
        "ctranslate2Version": ct2_version,
        "dllDirectories": dll_dirs,
        "gpuName": gpu_name,
        "vramTotalMb": vram_total_mb,
        "vramFreeMb": vram_free_mb,
        "videoEncoder": detect_encoder(),
    }


def doctor_report() -> dict[str, Any]:
    ffmpeg_path = shutil.which("ffmpeg")
    ffprobe_path = shutil.which("ffprobe")
    gpu = probe_gpu_status()
    cv_version = "missing"
    has_yunet_api = False
    try:
        import cv2

        cv_version = cv2.__version__
        has_yunet_api = hasattr(cv2, "FaceDetectorYN")
    except Exception:
        pass

    fw_version = "missing"
    try:
        import faster_whisper

        fw_version = faster_whisper.__version__
    except Exception:
        pass

    default_asr_model = os.environ.get("CLIPPING_ASR_MODEL") or (
        "deepdml/faster-whisper-large-v3-turbo-ct2"
        if gpu["cudaDeviceCount"] > 0 and (gpu["vramTotalMb"] or 0) >= 3500
        else "Systran/faster-whisper-medium"
    )
    return {
        "python": sys.version.split()[0],
        "ffmpeg": ffmpeg_path,
        "ffprobe": ffprobe_path,
        "fasterWhisper": fw_version,
        "opencv": cv_version,
        "hasYuNetApi": has_yunet_api,
        "yunetModelExists": YUNET_MODEL_PATH.is_file(),
        "defaultAsrModel": default_asr_model,
        "gpu": gpu,
    }
