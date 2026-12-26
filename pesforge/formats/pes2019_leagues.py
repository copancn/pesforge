"""PES 2019 competition tables (`Competition.bin` / `CompetitionEntry.bin`).

Both tables live in `common/etc/pesdb/` inside `Data/dt10_x64.cpk`, and the
`download/dt80_*.cpk` packs mounted by `DpFileList.bin` carry newer copies that
override the base ones (the last mounted pack wins).

Row layouts (little-endian)::

    Competition.bin       36 bytes
      0   u8      parent competition id (0 = top level)
      1   u8      competition id
      2   u8      confederation (0 none, 1 World, 2 Europe, 3 Asia, 4 South America,
                  5 Africa, 6 North America)
      3   u8      country / template code
      4   u32     flags (1 on a handful of cup / fake entries)
      8   char[20] code name, NUL padded (e.g. ``ENGLAND_D1_LEAGUE``)
      28  8 bytes reserved

    CompetitionEntry.bin  12 bytes
      0   u32     team id (matches the id in Team.bin)
      4   u16     stage (0 = league / cup roster, 3 = CL group, 5 = EL, 8/9 = Libertadores)
      6   u16     entry slot id (unique across the table)
      8   u8      competition id
      9   u8      group number (used by group-stage rows)
      10  u16     order inside the stage / group (authoritative: rows are not stored
                  contiguously per competition)

Only stage-0 rows are exposed as editable ("league rosters"); the other stages
are bracket / group seeding that the game manages on its own.
"""

from __future__ import annotations

import os
import struct

from pesforge.core.wesys import wesys_pack
from pesforge.formats._common import mounted_packs
from pesforge.formats.pes2019 import Cpk2019, TeamTable

COMP_REC = 36
COMP_CODE_OFF = 8
COMP_CODE_LEN = 20
ENTRY_REC = 12
ENTRY_FMT = "<IHHBBH"
ORDER_OFF = 10
COMP_ID_OFF = 8
GROUP_OFF = 9
STAGE_OFF = 4
ENTRY_ID_OFF = 6
TEAM_OFF = 0


def is_league_table(raw: bytes) -> bool:
    return len(raw) >= ENTRY_REC and len(raw) % ENTRY_REC == 0


class CompetitionTable:
    """Reader for the 36-byte `Competition.bin` rows."""

    def __init__(self, raw: bytes):
        if len(raw) % COMP_REC:
            raise ValueError("Unsupported competition table size")
        self.raw = bytes(raw)

    def __len__(self) -> int:
        return len(self.raw) // COMP_REC

    def _row(self, i: int) -> bytes:
        return self.raw[i * COMP_REC:(i + 1) * COMP_REC]

    def parent(self, i: int) -> int:
        return self._row(i)[0]

    def id(self, i: int) -> int:
        return self._row(i)[1]

    def confederation(self, i: int) -> int:
        return self._row(i)[2]

    def country(self, i: int) -> int:
        return self._row(i)[3]

    def flags(self, i: int) -> int:
        return struct.unpack_from("<I", self._row(i), 4)[0]

    def code(self, i: int) -> str:
        slot = self._row(i)[COMP_CODE_OFF:COMP_CODE_OFF + COMP_CODE_LEN]
        text = slot.split(b"\x00", 1)[0].decode("ascii", "replace").strip()
        return text or f"COMPETITION {self.id(i)}"

    def index_of(self, comp_id: int) -> int:
        for i in range(len(self)):
            if self.id(i) == comp_id:
                return i
        return -1


def resolve_game_dir(path: str) -> str:
    """Accept an install root, its Data/ or download/ folder, or any CPK inside it."""
    raw = str(path or "").strip()
    if not raw:
        raise ValueError("No PES 2019 folder selected")
    p = os.path.abspath(os.path.expanduser(raw))
    if os.path.isfile(p):
        folder = os.path.dirname(p)
    elif os.path.isdir(p):
        folder = p
    else:
        raise ValueError("That folder does not exist")
    if os.path.basename(folder).lower() in ("data", "download"):
        folder = os.path.dirname(folder)
    return folder


def candidate_packs(game_dir: str) -> list[str]:
    """The CPK load order: Data/dt10_x64.cpk first, then the DpFileList packs."""
    game = os.path.abspath(os.path.expanduser(game_dir or ""))
    out: list[str] = []
    base = os.path.join(game, "Data", "dt10_x64.cpk")
    if os.path.isfile(base):
        out.append(base)
    for name in mounted_packs(game):
        path = os.path.join(game, "download", name)
        if os.path.isfile(path) and path not in out:
            out.append(path)
    return out


def _team_list(db) -> list[dict]:
    try:
        if not db.entry("Team"):
            return []
        raw, _prefix = db.read_raw("Team")
        table = TeamTable(raw)
    except Exception:
        return []
    seen: set[int] = set()
    out: list[dict] = []
    for i in range(len(table)):
        tid = table.id(i)
        if tid in seen:
            continue
        seen.add(tid)
        name = table.name(i).strip() or f"TEAM {tid}"
        out.append({"id": tid, "name": name, "short": table.short(i).strip()})
    out.sort(key=lambda t: (t["name"].upper(), t["id"]))
    return out


def load_source(path: str) -> dict:
    """Read the effective league tables for a game folder or a CPK inside it.

    Returns a dict with `game_dir`, `source_path`, `source_name`, `carriers`
    (every pack that carries a copy of the tables), `entry_raw`, `prefix`,
    `comp_raw` and `teams` (all Team.bin entries of the effective pack).
    """
    raw_path = os.path.abspath(os.path.expanduser(str(path or "").strip()))
    game = resolve_game_dir(raw_path)
    candidates = candidate_packs(game)
    if os.path.isfile(raw_path) and raw_path not in candidates:
        candidates.append(raw_path)

    carriers: list[str] = []
    best = None
    for cpk_path in candidates:
        try:
            db = Cpk2019(cpk_path)
        except Exception:
            continue
        try:
            if not db.entry("CompetitionEntry") or not db.entry("Competition"):
                continue
            entry_raw, prefix = db.read_raw("CompetitionEntry")
            comp_raw, _comp_prefix = db.read_raw("Competition")
        except Exception:
            continue
        if len(entry_raw) % ENTRY_REC or len(comp_raw) % COMP_REC:
            continue
        carriers.append(cpk_path)
        best = {
            "db": db,
            "path": cpk_path,
            "entry_raw": entry_raw,
            "prefix": prefix,
            "comp_raw": comp_raw,
        }

    if best is None:
        raise ValueError("No PES 2019 league tables found in that folder")

    teams = _team_list(best["db"])
    if not teams:
        for cpk_path in reversed(candidates):
            if cpk_path == best["path"]:
                continue
            try:
                teams = _team_list(Cpk2019(cpk_path))
            except Exception:
                teams = []
            if teams:
                break

    return {
        "game_dir": game,
        "source_path": best["path"],
        "source_name": os.path.basename(best["path"]),
        "carriers": carriers,
        "entry_raw": best["entry_raw"],
        "prefix": best["prefix"],
        "comp_raw": best["comp_raw"],
        "teams": teams,
    }


def pack_rows(rows: list[bytes] | list[bytearray], prefix: bytes = b"\x04\x10\x81") -> bytes:
    """Wrap raw 12-byte rows into a WESYS payload ready for `Cpk2019.patch`."""
    return wesys_pack(b"".join(bytes(r) for r in rows), prefix or b"\x04\x10\x81")


def unpack_row(raw: bytes | bytearray) -> dict:
    team_id, stage, entry_id, comp, group, order = struct.unpack(ENTRY_FMT, raw)
    return {
        "team_id": team_id,
        "stage": stage,
        "entry_id": entry_id,
        "competition": comp,
        "group": group,
        "order": order,
    }


def pack_row(team_id: int, stage: int, entry_id: int, comp: int, group: int, order: int) -> bytes:
    return struct.pack(ENTRY_FMT, team_id, stage, entry_id, comp, group, order)
