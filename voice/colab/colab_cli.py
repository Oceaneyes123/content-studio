#!/usr/bin/env python3
"""Shared Google Colab CLI wrapper and session helpers for tools/*.py."""

from __future__ import annotations

import hashlib
import os
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

DEFAULT_WSL_DISTRO = "Ubuntu-22.04"
DEFAULT_GPU = "L4"
DEFAULT_TRANSFER_CHUNK_BYTES = 16 * 1024 * 1024  # Safe under Colab Jupyter proxy payload limits
DEFAULT_TRANSFER_WORKERS = 3
DEFAULT_DOWNLOAD_WORKERS = 4

_WINDOWS_DRIVE_RE = re.compile(r"^([A-Za-z]):[\\/](.*)$")
_BALANCE_RE = re.compile(r"Current\s+balance:\s*([0-9]+(?:\.[0-9]+)?)\s*compute\s+units", re.IGNORECASE)
_USAGE_RATE_RE = re.compile(r"Usage\s+rate:\s*([0-9]+(?:\.[0-9]+)?)\s*/hr", re.IGNORECASE)
_ACTIVE_ASSIGNMENTS_RE = re.compile(r"Active\s+assignments:\s*([0-9]+)", re.IGNORECASE)


def log(msg: str) -> None:
    """Print a timestamped status line."""
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def to_wsl_path(path: Path) -> str:
    """Convert a Windows path to a WSL /mnt/<drive>/... path."""
    resolved = str(path.resolve())
    match = _WINDOWS_DRIVE_RE.match(resolved)
    if match:
        drive = match.group(1).lower()
        rest = match.group(2).replace("\\", "/")
        return f"/mnt/{drive}/{rest}"
    return resolved.replace("\\", "/")


class ColabCLI:
    """Thin wrapper around google-colab-cli running natively or inside WSL."""

    def __init__(self, *, wsl_distro: str = DEFAULT_WSL_DISTRO, verbose: bool = False) -> None:
        self.wsl_distro = wsl_distro
        self.verbose = verbose
        self.use_wsl = sys.platform == "win32" and shutil.which("colab") is None

    def to_cli_path(self, path: Path) -> str:
        return to_wsl_path(path) if self.use_wsl else str(path.resolve())

    def _build_cmd(self, args: list[str], *, env: dict[str, str] | None = None) -> list[str]:
        if not self.use_wsl:
            return ["colab", *args]
        exports = ['export PATH="$HOME/.local/bin:$PATH"']
        if env:
            for k, v in env.items():
                exports.append(f"export {k}={shlex.quote(str(v))}")
        quoted = " ".join(shlex.quote(a) for a in args)
        bash_cmd = "; ".join(exports) + f"; colab {quoted}"
        return ["wsl", "-d", self.wsl_distro, "--", "bash", "-lc", bash_cmd]

    def run(
        self,
        args: list[str],
        *,
        stdin_text: str | None = None,
        stream: bool = True,
        check: bool = True,
        env: dict[str, str] | None = None,
        process_timeout: float | None = None,
    ) -> subprocess.CompletedProcess[str]:
        cmd = self._build_cmd(args, env=env)
        sub_env = {**os.environ, **env} if (env and not self.use_wsl) else None
        if self.verbose:
            log(f"CMD: {' '.join(cmd)}")

        if not stream:
            try:
                proc = subprocess.run(
                    cmd,
                    input=stdin_text,
                    text=True,
                    capture_output=True,
                    encoding="utf-8",
                    errors="replace",
                    env=sub_env,
                    timeout=process_timeout,
                )
            except subprocess.TimeoutExpired as exc:
                raise RuntimeError(f"colab {' '.join(args[:2])} timed out after {process_timeout}s") from exc
            if check and proc.returncode != 0:
                detail = (proc.stderr or proc.stdout or "").strip()
                raise RuntimeError(f"colab {' '.join(args[:2])} failed (exit {proc.returncode}): {detail}")
            return proc

        proc = subprocess.Popen(
            cmd,
            stdin=subprocess.PIPE if stdin_text is not None else None,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
            bufsize=1,
            env=sub_env,
        )
        assert proc.stdout is not None
        if stdin_text is not None and proc.stdin is not None:
            proc.stdin.write(stdin_text)
            proc.stdin.close()

        lines: list[str] = []
        timed_out = threading.Event()
        kill_timer: threading.Timer | None = None
        disconnect_timer: threading.Timer | None = None

        def _force_kill(reason: str) -> None:
            timed_out.set()
            try:
                proc.kill()
            except OSError:
                pass
            if self.verbose:
                log(f"Watchdog killed colab subprocess ({reason})")

        if process_timeout is not None:
            kill_timer = threading.Timer(process_timeout, _force_kill, args=(f"timeout {process_timeout}s",))
            kill_timer.daemon = True
            kill_timer.start()

        try:
            for line in proc.stdout:
                lines.append(line)
                print(line, end="", flush=True)
                if "RuntimeError: Connection was lost." in line and disconnect_timer is None:
                    disconnect_timer = threading.Timer(10.0, _force_kill, args=("connection lost hang",))
                    disconnect_timer.daemon = True
                    disconnect_timer.start()
            try:
                returncode = proc.wait(timeout=30.0 if process_timeout is None else min(30.0, process_timeout))
            except subprocess.TimeoutExpired as exc:
                proc.kill()
                proc.wait()
                raise RuntimeError(f"colab {' '.join(args[:2])} hung after stdout closed") from exc
        finally:
            if kill_timer is not None:
                kill_timer.cancel()
            if disconnect_timer is not None:
                disconnect_timer.cancel()
        output = "".join(lines)
        if timed_out.is_set() and "Connection was lost." not in output:
            raise RuntimeError(f"colab {' '.join(args[:2])} timed out after {process_timeout}s")
        if check and returncode != 0:
            raise RuntimeError(f"colab {' '.join(args[:2])} failed (exit {returncode}): {output.strip()}")
        return subprocess.CompletedProcess(cmd, returncode, stdout=output, stderr="")

    def sessions(self) -> str:
        return self.run(["sessions"], stream=False).stdout

    def usage(self) -> str:
        return self.run(["usage"], stream=False).stdout

    def new(
        self,
        session: str,
        *,
        gpu: str | None = DEFAULT_GPU,
        high_mem: bool = False,
        assign_retries: int | None = None,
    ) -> None:
        args = ["new", "-s", session]
        if gpu and gpu.upper() != "CPU":
            args.extend(["--gpu", gpu.upper()])
        if high_mem:
            args.append("--high-mem")
        env = {"COLAB_CLI_ASSIGN_RETRIES": str(assign_retries)} if assign_retries is not None else None
        self.run(args, stream=True, env=env)

    def stop(self, session: str) -> None:
        self.run(["stop", "-s", session], stream=True, check=False)

    def upload(
        self,
        session: str,
        local_path: Path,
        remote_path: str,
        *,
        chunk_bytes: int = DEFAULT_TRANSFER_CHUNK_BYTES,
    ) -> None:
        size = local_path.stat().st_size
        if size <= chunk_bytes:
            self.run(["upload", "-s", session, self.to_cli_path(local_path), remote_path], stream=True)
            return

        total_chunks = (size + chunk_bytes - 1) // chunk_bytes
        stage_dir = f"/content/.hf_up_{hashlib.sha1(remote_path.encode('utf-8')).hexdigest()[:10]}"
        log(f"Chunked upload: {local_path.name} ({size / (1024 * 1024):.1f} MB) in {total_chunks} part(s)...")
        self.exec_code(
            session,
            (
                "import shutil\n"
                "from pathlib import Path\n"
                f"p = Path({stage_dir!r})\n"
                "if p.exists(): shutil.rmtree(p)\n"
                "p.mkdir(parents=True, exist_ok=True)\n"
                f"Path({remote_path!r}).parent.mkdir(parents=True, exist_ok=True)\n"
            ),
            timeout=60.0,
        )

        hasher = hashlib.sha256()
        with tempfile.TemporaryDirectory(prefix="colab_up_") as tmp_dir:
            tmp_root = Path(tmp_dir)
            parts: list[tuple[int, Path, str]] = []
            with local_path.open("rb") as src:
                for idx in range(total_chunks):
                    data = src.read(chunk_bytes)
                    hasher.update(data)
                    part_name = f"part_{idx:04d}.bin"
                    local_part = tmp_root / part_name
                    local_part.write_bytes(data)
                    parts.append((idx, local_part, f"{stage_dir}/{part_name}"))

            def _upload_one(item: tuple[int, Path, str]) -> None:
                idx, local_part, remote_part = item
                mb = local_part.stat().st_size / (1024 * 1024)
                for attempt in range(3):
                    try:
                        self.run(
                            ["upload", "-s", session, self.to_cli_path(local_part), remote_part],
                            stream=False,
                            process_timeout=180.0,
                        )
                        log(f"  [upload {idx + 1}/{total_chunks}] {mb:.1f} MB")
                        return
                    except Exception:
                        if attempt == 2:
                            raise
                        time.sleep(2.0 * (attempt + 1))

            with ThreadPoolExecutor(max_workers=min(DEFAULT_TRANSFER_WORKERS, total_chunks)) as pool:
                futs = [pool.submit(_upload_one, item) for item in parts]
                for fut in as_completed(futs):
                    fut.result()

        expected_sha = hasher.hexdigest()
        assemble_out = self.exec_code(
            session,
            (
                "import hashlib, os, shutil\n"
                "from pathlib import Path\n"
                f"stage = Path({stage_dir!r})\n"
                f"dst = Path({remote_path!r})\n"
                "tmp_dst = dst.with_name(dst.name + '.part')\n"
                "h = hashlib.sha256()\n"
                "with tmp_dst.open('wb') as out:\n"
                f"    for idx in range({total_chunks}):\n"
                "        chunk = (stage / f'part_{idx:04d}.bin').read_bytes()\n"
                "        h.update(chunk)\n"
                "        out.write(chunk)\n"
                f"if h.hexdigest() != {expected_sha!r}:\n"
                "    raise RuntimeError('Chunked upload SHA-256 mismatch')\n"
                "os.replace(tmp_dst, dst)\n"
                "shutil.rmtree(stage, ignore_errors=True)\n"
                "print('CHUNKED_UPLOAD_OK', dst.stat().st_size)\n"
            ),
            timeout=300.0,
        )
        if "CHUNKED_UPLOAD_OK" not in assemble_out:
            raise RuntimeError(f"Failed to assemble uploaded chunks for {remote_path}")

    def download(
        self,
        session: str,
        remote_path: str,
        local_path: Path,
        *,
        chunk_bytes: int = DEFAULT_TRANSFER_CHUNK_BYTES,
    ) -> None:
        local_path.parent.mkdir(parents=True, exist_ok=True)
        probe = self.exec_code(
            session,
            (
                "from pathlib import Path\n"
                f"p = Path({remote_path!r})\n"
                "if not p.is_file(): raise FileNotFoundError(str(p))\n"
                "print('REMOTE_SIZE', p.stat().st_size)\n"
            ),
            timeout=60.0,
        )
        m = re.search(r"REMOTE_SIZE\s+(\d+)", probe)
        if not m:
            raise RuntimeError(f"Could not determine remote file size for {remote_path}")
        size = int(m.group(1))
        if size <= chunk_bytes:
            self.run(["download", "-s", session, remote_path, self.to_cli_path(local_path)], stream=True)
            return

        stage_dir = f"/content/.hf_dl_{hashlib.sha1(remote_path.encode('utf-8')).hexdigest()[:10]}"
        log(f"Chunked download: {Path(remote_path).name} ({size / (1024 * 1024):.1f} MB)...")
        split_out = self.exec_code(
            session,
            (
                "import hashlib, shutil\n"
                "from pathlib import Path\n"
                f"src = Path({remote_path!r})\n"
                f"stage = Path({stage_dir!r})\n"
                "if stage.exists(): shutil.rmtree(stage)\n"
                "stage.mkdir(parents=True, exist_ok=True)\n"
                "h = hashlib.sha256()\n"
                "count = 0\n"
                "with src.open('rb') as f:\n"
                "    while True:\n"
                f"        buf = f.read({chunk_bytes})\n"
                "        if not buf: break\n"
                "        h.update(buf)\n"
                "        (stage / f'part_{count:04d}.bin').write_bytes(buf)\n"
                "        count += 1\n"
                "print('SPLIT_INFO', count, h.hexdigest())\n"
            ),
            timeout=300.0,
        )
        sm = re.search(r"SPLIT_INFO\s+(\d+)\s+([0-9a-f]{64})", split_out)
        if not sm:
            raise RuntimeError(f"Failed to split remote file {remote_path} for download")
        total_chunks = int(sm.group(1))
        expected_sha = sm.group(2)

        tmp_local = local_path.with_name(local_path.name + ".dlpart")
        hasher = hashlib.sha256()
        try:
            with tempfile.TemporaryDirectory(prefix="colab_dl_") as tmp_dir:
                tmp_root = Path(tmp_dir)
                items = [
                    (idx, f"part_{idx:04d}.bin", tmp_root / f"part_{idx:04d}.bin")
                    for idx in range(total_chunks)
                ]

                def _download_one(item: tuple[int, str, Path]) -> tuple[int, Path]:
                    idx, part_name, local_part = item
                    for attempt in range(3):
                        try:
                            self.run(
                                ["download", "-s", session, f"{stage_dir}/{part_name}", self.to_cli_path(local_part)],
                                stream=False,
                                process_timeout=180.0,
                            )
                            mb = local_part.stat().st_size / (1024 * 1024)
                            log(f"  [download {idx + 1}/{total_chunks}] {mb:.1f} MB")
                            return idx, local_part
                        except Exception as exc:
                            msg = str(exc)
                            if attempt == 2 or "appears to be lost" in msg or "not found" in msg.lower():
                                raise
                            if local_part.exists():
                                local_part.unlink(missing_ok=True)
                            time.sleep(2.0 * (attempt + 1))
                    raise RuntimeError(f"Unreachable retry exit for {part_name}")

                workers = min(DEFAULT_DOWNLOAD_WORKERS, total_chunks)
                with ThreadPoolExecutor(max_workers=workers) as pool:
                    futs = [pool.submit(_download_one, item) for item in items]
                    for fut in as_completed(futs):
                        fut.result()

                with tmp_local.open("wb") as out:
                    for _, _, local_part in items:
                        data = local_part.read_bytes()
                        hasher.update(data)
                        out.write(data)
                        local_part.unlink(missing_ok=True)
            if hasher.hexdigest() != expected_sha:
                raise RuntimeError(f"Chunked download SHA-256 mismatch for {local_path.name}")
            os.replace(tmp_local, local_path)
        finally:
            if tmp_local.exists():
                tmp_local.unlink(missing_ok=True)
            try:
                self.exec_code(
                    session,
                    f"import shutil; shutil.rmtree({stage_dir!r}, ignore_errors=True)",
                    timeout=60.0,
                )
            except Exception:
                pass

    def install(self, session: str, packages: list[str]) -> None:
        self.run(["install", "-s", session, *packages], stream=True)

    def exec_code(self, session: str, code: str, *, timeout: float = 3600.0, retries: int = 2) -> str:
        payload = code if code.endswith("\n") else code + "\n"
        for attempt in range(retries + 1):
            res = self.run(
                ["exec", "-s", session, "--timeout", str(timeout)],
                stdin_text=payload,
                stream=True,
                check=False,
                process_timeout=max(120.0, timeout + 120.0),
            )
            if res.returncode == 0 and "Connection was lost." not in res.stdout:
                return res.stdout
            if attempt < retries and "Connection was lost." in res.stdout and timeout <= 300.0:
                log("Transient Colab WebSocket disconnect; retrying command...")
                time.sleep(3.0)
                continue
            if res.returncode != 0:
                raise RuntimeError(f"colab exec -s failed (exit {res.returncode}): {res.stdout.strip()}")
            if "Connection was lost." in res.stdout:
                raise RuntimeError(f"colab exec -s lost connection: {res.stdout.strip()}")
            return res.stdout
        raise RuntimeError("colab exec -s failed unexpectedly")


def session_exists(sessions_output: str, session: str) -> bool:
    """Return True if `session` appears in `colab sessions` output."""
    pattern = re.compile(rf"(?:^|[\s\[]){re.escape(session)}(?:[\s\]]|$)")
    return any(pattern.search(line) for line in sessions_output.splitlines())


def parse_usage_info(usage_output: str) -> dict[str, float | int | None]:
    """Parse compute unit balance, burn rate, and active assignments from `colab usage`."""
    balance_m = _BALANCE_RE.search(usage_output)
    rate_m = _USAGE_RATE_RE.search(usage_output)
    active_m = _ACTIVE_ASSIGNMENTS_RE.search(usage_output)
    return {
        "balance": float(balance_m.group(1)) if balance_m else None,
        "usage_rate": float(rate_m.group(1)) if rate_m else None,
        "active_assignments": int(active_m.group(1)) if active_m else None,
    }


def safe_usage_info(cli: ColabCLI) -> dict[str, float | int | None] | None:
    """Fetch Colab usage info without failing the caller if the check errors."""
    try:
        return parse_usage_info(cli.usage())
    except Exception as exc:  # noqa: BLE001
        log(f"Warning: could not read Colab compute unit balance ({exc})")
        return None


def provision_session(
    cli: ColabCLI,
    session: str,
    *,
    gpu: str,
    fallback_gpu: str | None,
    high_mem: bool,
    reuse: bool,
) -> bool:
    """Ensure Colab session exists. Returns True if a fresh session was created."""
    existing = cli.sessions()
    if session_exists(existing, session):
        if reuse:
            log(f"Reusing existing Colab session '{session}'.")
            return False
        raise SystemExit(
            f"Colab session '{session}' is already active. "
            f"Pass --reuse to attach to it, or --stop-session {session} to release it first."
        )

    fb = None if not fallback_gpu or fallback_gpu.lower() == "none" else fallback_gpu
    has_fallback = bool(fb and fb.upper() != gpu.upper())
    try:
        log(f"Creating Colab session '{session}' (--gpu {gpu})...")
        cli.new(session, gpu=gpu, high_mem=high_mem, assign_retries=0 if has_fallback else None)
        return True
    except RuntimeError as exc:
        msg = str(exc).lower()
        if has_fallback and (
            "400" in msg or "503" in msg or "quota" in msg or "unavailable" in msg or "timeout" in msg
        ):
            assert fb is not None
            log(f"{gpu} allocation failed ({exc}); retrying with --gpu {fb}...")
            cli.new(session, gpu=fb, high_mem=high_mem)
            return True
        raise


def compute_usage_summary(
    start_usage: dict[str, float | int | None] | None,
    end_usage: dict[str, float | int | None] | None,
    *,
    scope: str | None = None,
) -> dict[str, Any] | None:
    """Compute and log compute-unit delta between start and end usage snapshots."""
    start_bal = start_usage.get("balance") if start_usage else None
    end_bal = end_usage.get("balance") if end_usage else None
    end_rate = end_usage.get("usage_rate") if end_usage else None
    if start_bal is not None and end_bal is not None:
        used = round(max(0.0, float(start_bal) - float(end_bal)), 4)
        summary: dict[str, Any] = {
            "balance_before": float(start_bal),
            "balance_after": float(end_bal),
            "used": used,
        }
        if scope:
            summary["scope"] = scope
        rate_note = f" | current rate: {end_rate:.2f}/hr" if end_rate is not None else ""
        log(f"Compute units used by this run: {used:.2f} (balance: {start_bal:.2f} -> {end_bal:.2f}{rate_note})")
        return summary
    if end_bal is not None:
        log(f"Colab balance after run: {end_bal:.2f} compute units")
        return {
            "balance_before": None,
            "balance_after": float(end_bal),
            "used": None,
        }
    return None
