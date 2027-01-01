"""Stage private, verified copies for readers that reopen their inputs by path."""

from __future__ import annotations

import hashlib
import os
import re
import stat
from pathlib import Path

from .config import is_within

MAX_TRANSCRIPT_BYTES = 40_000_000
MAX_DEPENDENCY_BYTES = 64_000_000
SHA256 = re.compile(r"[a-f0-9]{64}")


def stage_file(
    filename: str | Path,
    roots: list[Path],
    destination: Path,
    label: str,
    *,
    expected_sha256: str | None,
    max_bytes: int | None = None,
) -> str:
    if expected_sha256 is not None and not SHA256.fullmatch(expected_sha256):
        raise RuntimeError(f"{label} is missing a verified identity. Re-queue using the updated dashboard.")
    raw = Path(filename)
    if not raw.is_absolute():
        raise RuntimeError(f"{label} must be an absolute local path.")
    path = raw.resolve(strict=True)
    if not any(is_within(root, path) for root in roots):
        raise RuntimeError(f"{label} is outside allowed Clipping Studio roots.")

    before = path.stat(follow_symlinks=False)
    flags = os.O_RDONLY | getattr(os, "O_BINARY", 0) | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)
    digest = hashlib.sha256()
    with os.fdopen(os.open(path, flags), "rb") as opened:
        info = os.fstat(opened.fileno())
        if not stat.S_ISREG(info.st_mode) or not os.path.samestat(before, info) or raw.resolve() != path:
            raise RuntimeError(f"{label} changed during verification.")
        if max_bytes is not None and info.st_size > max_bytes:
            raise RuntimeError(f"{label} exceeds the verified size limit.")
        remaining = info.st_size
        with destination.open("xb") as staged:
            while remaining:
                chunk = opened.read(min(remaining, 1024 * 1024))
                if not chunk:
                    raise RuntimeError(f"{label} changed during verification.")
                remaining -= len(chunk)
                digest.update(chunk)
                staged.write(chunk)
        after = os.fstat(opened.fileno())
        if opened.read(1) or (info.st_size, info.st_mtime_ns, info.st_ctime_ns) != (
            after.st_size, after.st_mtime_ns, after.st_ctime_ns,
        ):
            raise RuntimeError(f"{label} changed during verification.")

    actual = digest.hexdigest()
    if expected_sha256 is not None and actual != expected_sha256:
        raise RuntimeError(f"{label} changed. Restore the verified file or re-ingest the source and review a new clip.")
    return actual


def stage_transcript(payload: dict, roots: list[Path], directory: Path) -> Path:
    if not payload.get("sourceId") or not payload.get("transcriptVersionId"):
        raise RuntimeError("Transcript is missing its verified source or version.")
    path = directory / "words.json"
    stage_file(payload["wordsJsonPath"], roots, path, "Transcript",
               expected_sha256=str(payload.get("wordsSha256") or ""), max_bytes=MAX_TRANSCRIPT_BYTES)
    return path
