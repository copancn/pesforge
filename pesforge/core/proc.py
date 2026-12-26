"""Portable "is the game running?" probe used after saving databases."""

from __future__ import annotations

import os
import shutil
import subprocess

# Keep helper console windows from flashing when the desktop app shells out on Windows.
_NO_WINDOW = 0x08000000 if os.name == "nt" else 0


def _run_quiet(args: list[str]) -> subprocess.CompletedProcess | None:
    try:
        return subprocess.run(
            args,
            capture_output=True,
            text=True,
            errors="replace",
            timeout=8,
            creationflags=_NO_WINDOW,
        )
    except (OSError, subprocess.SubprocessError):
        return None


def _windows_running(names: list[str]) -> bool:
    for name in names:
        proc = _run_quiet(["tasklist", "/FI", f"IMAGENAME eq {name}", "/NH", "/FO", "CSV"])
        if proc is not None and name.lower() in (proc.stdout or "").lower():
            return True
    return False


def _posix_running(names: list[str]) -> bool:
    proc_root = "/proc"
    if os.path.isdir(proc_root):
        for pid in os.listdir(proc_root):
            if not pid.isdigit():
                continue
            try:
                exe = os.readlink(f"{proc_root}/{pid}/exe")
            except OSError:
                continue
            low = exe.lower()
            if any(name.lower() in low for name in names):
                return True
        return False
    pgrep = shutil.which("pgrep")
    if not pgrep:
        return False
    for name in names:
        proc = _run_quiet([pgrep, "-f", name])
        if proc is not None and proc.returncode == 0:
            return True
    return False


def game_running(exes) -> bool:
    """True when any executable name in `exes` (str or iterable) is running."""
    names = [e for e in ((exes,) if isinstance(exes, str) else tuple(exes)) if e]
    if not names:
        return False
    if os.name == "nt":
        return _windows_running(names)
    return _posix_running(names)
