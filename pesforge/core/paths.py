"""OS-aware path helpers shared by config, format discovery, and the launchers."""

from __future__ import annotations

import os

IS_WINDOWS = os.name == "nt"


def existing_drives() -> list[str]:
    """Drive roots like ``C:/`` that exist on this Windows host (empty elsewhere)."""
    if not IS_WINDOWS:
        return []
    return [f"{letter}:/" for letter in "CDEFGHIJKLMNOPQRSTUVWXYZ" if os.path.isdir(f"{letter}:/")]


def windows_install_patterns(*names: str) -> tuple[str, ...]:
    """Glob patterns for game folders on every local drive: ``<drive>/<base>/<name>``.

    Non-Windows hosts get an empty tuple, so callers can concatenate the result
    onto their POSIX/Steam/Wine patterns without branching.
    """
    if not IS_WINDOWS:
        return ()
    bases = (
        "Program Files (x86)",
        "Program Files",
        "Program Files (x86)/Steam/steamapps/common",
        "Program Files/Steam/steamapps/common",
        "SteamLibrary/steamapps/common",
        "Steam/steamapps/common",
        "Games",
        "",
    )
    out: list[str] = []
    for drive in existing_drives():
        for base in bases:
            for name in names:
                out.append(f"{drive}{base}/{name}" if base else f"{drive}{name}")
    return tuple(out)
