"""Stateful PES 2019 league editor session (RPC backend for the League Editor screen)."""

from __future__ import annotations

import os
import struct

from pesforge.core import backups as _backups
from pesforge.core import config as settings
from pesforge.core import detect
from pesforge.core import proc as _proc
from pesforge.formats import pes2019_leagues as leagues
from pesforge.formats.pes2019 import Cpk2019

GAME_EXES = ("PES2019.exe",)
MAX_UNDO = 100


class LeagueSession:
    """In-memory editor over the effective `CompetitionEntry.bin` table."""

    def __init__(self):
        self._clear()

    # ------------------------------------------------------------------ lifecycle
    def _clear(self) -> None:
        self.game = ""
        self.source_path = ""
        self.source_name = ""
        self.carriers: list[str] = []
        self.prefix = b"\x04\x10\x81"
        self.comp_table: leagues.CompetitionTable | None = None
        self.rows: list[list] = []          # [uid, bytearray(12)]
        self.orig_by_uid: dict[int, bytes] = {}
        self._next_uid = 0
        self.team_infos: list[dict] = []
        self.team_names: dict[int, str] = {}
        self.undo_stack: list[tuple] = []
        self.redo_stack: list[tuple] = []

    def _require(self) -> None:
        if self.comp_table is None:
            raise ValueError("No league data loaded")

    def _install_rows(self, raw: bytes) -> None:
        self.rows = []
        self.orig_by_uid = {}
        self._next_uid = 0
        for pos in range(0, len(raw), leagues.ENTRY_REC):
            chunk = bytearray(raw[pos:pos + leagues.ENTRY_REC])
            uid = self._next_uid
            self._next_uid += 1
            self.rows.append([uid, chunk])
            self.orig_by_uid[uid] = bytes(chunk)

    def discover(self) -> dict:
        installs: list[dict] = []
        seen: set[str] = set()
        for inst in detect.discover_installs():
            if inst.get("vintage") != "pes2019":
                continue
            seen.add(os.path.normcase(inst["game_dir"]))
            installs.append({**inst, "has_leagues": True})
        game = detect.game_dir("pes2019")
        if game and os.path.normcase(game) not in seen:
            installs.append(
                {
                    "vintage": "pes2019",
                    "label": "PES 2019",
                    "short_label": "PES 2019",
                    "path": game,
                    "filename": "",
                    "game_dir": game,
                    "has_leagues": bool(leagues.candidate_packs(game)),
                }
            )
        return {"installs": installs, "start_folder": detect.import_start_folder()}

    def load(self, path: str) -> dict:
        src = leagues.load_source(path)
        self._clear()
        self.game = src["game_dir"]
        self.source_path = src["source_path"]
        self.source_name = src["source_name"]
        self.carriers = list(src["carriers"])
        self.prefix = src["prefix"] or b"\x04\x10\x81"
        self.comp_table = leagues.CompetitionTable(src["comp_raw"])
        self.team_infos = list(src["teams"])
        self.team_names = {t["id"]: t["name"] for t in self.team_infos}
        self._install_rows(src["entry_raw"])
        return self._payload()

    def unload(self) -> dict:
        self._clear()
        return self._payload()

    # ------------------------------------------------------------------ payload
    def _dirty_count(self) -> int:
        if self.comp_table is None:
            return 0
        current_uids = {uid for uid, _raw in self.rows}
        changed = sum(1 for uid, raw in self.rows if self.orig_by_uid.get(uid) != bytes(raw))
        removed = len(set(self.orig_by_uid) - current_uids)
        return changed + removed

    def _state(self) -> dict:
        loaded = self.comp_table is not None
        return {
            "loaded": loaded,
            "game_dir": self.game,
            "source_pack": self.source_name,
            "source_pack_path": self.source_path,
            "pack_count": len(self.carriers),
            "row_count": len(self.rows) if loaded else 0,
            "competition_count": len(self.comp_table) if loaded else 0,
            "team_count": len(self.team_infos),
            "dirty_count": self._dirty_count() if loaded else 0,
            "can_undo": bool(self.undo_stack),
            "can_redo": bool(self.redo_stack),
            "undo_desc": self.undo_stack[-1][0] if self.undo_stack else "",
            "redo_desc": self.redo_stack[-1][0] if self.redo_stack else "",
        }

    def _competitions(self) -> list[dict]:
        if self.comp_table is None:
            return []
        ct = self.comp_table
        grouped: dict[int, list[tuple[dict, bool]]] = {}
        for uid, raw in self.rows:
            d = leagues.unpack_row(raw)
            grouped.setdefault(d["competition"], []).append((d, self.orig_by_uid.get(uid) != bytes(raw)))
        out: list[dict] = []
        for i in range(len(ct)):
            cid = ct.id(i)
            entries = grouped.get(cid, [])
            groups_map: dict[tuple[int, int], list[dict]] = {}
            comp_edited = False
            for d, edited in entries:
                key = (d["stage"], d["group"])
                groups_map.setdefault(key, []).append(
                    {
                        "index": 0,
                        "team_id": d["team_id"],
                        "name": self.team_names.get(d["team_id"], f"TEAM {d['team_id']}"),
                        "order": d["order"],
                        "entry_id": d["entry_id"],
                        "edited": edited,
                    }
                )
                comp_edited = comp_edited or edited
            groups = []
            for stage, group in sorted(groups_map):
                items = sorted(groups_map[(stage, group)], key=lambda t: (t["order"], t["entry_id"]))
                for idx, item in enumerate(items):
                    item["index"] = idx
                groups.append({"stage": stage, "group": group, "editable": stage == 0, "teams": items})
            out.append(
                {
                    "id": cid,
                    "code": ct.code(i),
                    "parent": ct.parent(i),
                    "confederation": ct.confederation(i),
                    "country": ct.country(i),
                    "flags": ct.flags(i),
                    "groups": groups,
                    "team_count": sum(len(g["teams"]) for g in groups),
                    "editable": any(g["editable"] for g in groups),
                    "edited": comp_edited,
                }
            )
        return out

    def _payload(self) -> dict:
        return {
            "state": self._state(),
            "competitions": self._competitions(),
            "teams": self.team_infos,
        }

    # ------------------------------------------------------------------ edits
    def _comp_index(self, comp_id: int) -> int:
        assert self.comp_table is not None
        idx = self.comp_table.index_of(int(comp_id))
        if idx < 0:
            raise ValueError("Unknown competition")
        return idx

    def _comp_code(self, comp_id: int) -> str:
        idx = self.comp_table.index_of(int(comp_id)) if self.comp_table is not None else -1
        return self.comp_table.code(idx) if idx >= 0 else str(comp_id)

    def _check_editable(self, stage: int) -> None:
        if int(stage) != 0:
            raise ValueError("This tournament stage is read-only")

    def _group_rows(self, comp_id: int, stage: int, group: int) -> list[int]:
        found = []
        for pos, (_uid, raw) in enumerate(self.rows):
            d = leagues.unpack_row(raw)
            if d["competition"] == comp_id and d["stage"] == stage and d["group"] == group:
                found.append((d["order"], d["entry_id"], pos))
        found.sort()
        return [pos for _o, _e, pos in found]

    def _push_undo(self, desc: str) -> None:
        self.undo_stack.append((desc, [(uid, bytes(raw)) for uid, raw in self.rows], self._next_uid))
        del self.undo_stack[:-MAX_UNDO]
        self.redo_stack.clear()

    def _check_team(self, team_id: int) -> int:
        tid = int(team_id)
        if self.team_names and tid not in self.team_names:
            raise ValueError("Unknown team")
        return tid

    def move(self, comp_id: int, stage: int, group: int, index: int, delta: int) -> dict:
        self._require()
        comp_id, stage, group = int(comp_id), int(stage), int(group)
        self._comp_index(comp_id)
        self._check_editable(stage)
        positions = self._group_rows(comp_id, stage, group)
        i = int(index)
        j = i + int(delta)
        if i < 0 or i >= len(positions):
            raise ValueError("Position out of range")
        if j < 0 or j >= len(positions) or j == i:
            return self._payload()
        pi, pj = positions[i], positions[j]
        ri, rj = self.rows[pi][1], self.rows[pj][1]
        oi = struct.unpack_from("<H", ri, leagues.ORDER_OFF)[0]
        oj = struct.unpack_from("<H", rj, leagues.ORDER_OFF)[0]
        self._push_undo(f"{self._comp_code(comp_id)}: move team")
        if oi != oj:
            struct.pack_into("<H", ri, leagues.ORDER_OFF, oj)
            struct.pack_into("<H", rj, leagues.ORDER_OFF, oi)
        else:  # duplicate order values: fall back to swapping the team ids
            ti = struct.unpack_from("<I", ri, leagues.TEAM_OFF)[0]
            tj = struct.unpack_from("<I", rj, leagues.TEAM_OFF)[0]
            struct.pack_into("<I", ri, leagues.TEAM_OFF, tj)
            struct.pack_into("<I", rj, leagues.TEAM_OFF, ti)
        return self._payload()

    def replace(self, comp_id: int, stage: int, group: int, index: int, team_id: int) -> dict:
        self._require()
        comp_id, stage, group = int(comp_id), int(stage), int(group)
        self._comp_index(comp_id)
        self._check_editable(stage)
        tid = self._check_team(team_id)
        positions = self._group_rows(comp_id, stage, group)
        i = int(index)
        if i < 0 or i >= len(positions):
            raise ValueError("Position out of range")
        pos = positions[i]
        raw = self.rows[pos][1]
        current = struct.unpack_from("<I", raw, leagues.TEAM_OFF)[0]
        if current == tid:
            return self._payload()
        for other in positions:
            if other != pos and struct.unpack_from("<I", self.rows[other][1], leagues.TEAM_OFF)[0] == tid:
                raise ValueError("Team is already in this group")
        self._push_undo(f"{self._comp_code(comp_id)}: replace team")
        struct.pack_into("<I", raw, leagues.TEAM_OFF, tid)
        return self._payload()

    def add(self, comp_id: int, stage: int, group: int, team_id: int) -> dict:
        self._require()
        comp_id, stage, group = int(comp_id), int(stage), int(group)
        self._comp_index(comp_id)
        self._check_editable(stage)
        tid = self._check_team(team_id)
        positions = self._group_rows(comp_id, stage, group)
        for pos in positions:
            if struct.unpack_from("<I", self.rows[pos][1], leagues.TEAM_OFF)[0] == tid:
                raise ValueError("Team is already in this group")
        max_entry = max(
            (leagues.unpack_row(raw)["entry_id"] for _uid, raw in self.rows), default=0
        )
        if max_entry >= 0xFFFF:
            raise ValueError("Entry table is full")
        max_order = max(
            (leagues.unpack_row(self.rows[pos][1])["order"] for pos in positions), default=0
        )
        if max_order >= 0xFFFF:
            raise ValueError("Order value out of range")
        self._push_undo(f"{self._comp_code(comp_id)}: add team")
        raw = bytearray(
            leagues.pack_row(tid, stage, max_entry + 1, comp_id, group, max_order + 1)
        )
        uid = self._next_uid
        self._next_uid += 1
        self.rows.append([uid, raw])
        return self._payload()

    def remove(self, comp_id: int, stage: int, group: int, index: int) -> dict:
        self._require()
        comp_id, stage, group = int(comp_id), int(stage), int(group)
        self._comp_index(comp_id)
        self._check_editable(stage)
        positions = self._group_rows(comp_id, stage, group)
        i = int(index)
        if i < 0 or i >= len(positions):
            raise ValueError("Position out of range")
        self._push_undo(f"{self._comp_code(comp_id)}: remove team")
        del self.rows[positions[i]]
        return self._payload()

    # ------------------------------------------------------------------ history
    def undo(self) -> dict:
        self._require()
        if not self.undo_stack:
            return self._payload()
        desc, rows, next_uid = self.undo_stack.pop()
        self.redo_stack.append((desc, [(uid, bytes(raw)) for uid, raw in self.rows], self._next_uid))
        self.rows = [[uid, bytearray(raw)] for uid, raw in rows]
        self._next_uid = next_uid
        return self._payload()

    def redo(self) -> dict:
        self._require()
        if not self.redo_stack:
            return self._payload()
        desc, rows, next_uid = self.redo_stack.pop()
        self.undo_stack.append((desc, [(uid, bytes(raw)) for uid, raw in self.rows], self._next_uid))
        self.rows = [[uid, bytearray(raw)] for uid, raw in rows]
        self._next_uid = next_uid
        return self._payload()

    def reset(self) -> dict:
        self._require()
        raw, _prefix = Cpk2019(self.source_path).read_raw("CompetitionEntry")
        if len(raw) % leagues.ENTRY_REC:
            raise ValueError("Unsupported league table format")
        self._install_rows(raw)
        self.undo_stack.clear()
        self.redo_stack.clear()
        return self._payload()

    # ------------------------------------------------------------------ save
    def _report_rows(self) -> list[tuple[int, str, object, object]]:
        rows: list[tuple[int, str, object, object]] = []
        current_uids = set()
        for uid, raw in self.rows:
            current_uids.add(uid)
            was = self.orig_by_uid.get(uid)
            now = bytes(raw)
            if was == now:
                continue
            d = leagues.unpack_row(raw)
            code = self._comp_code(d["competition"])
            team = self.team_names.get(d["team_id"], f"TEAM {d['team_id']}")
            if was is None:
                rows.append((d["team_id"], code, "-", f"{team} (order {d['order']})"))
                continue
            old = leagues.unpack_row(was)
            old_team = self.team_names.get(old["team_id"], f"TEAM {old['team_id']}")
            rows.append(
                (
                    d["team_id"],
                    code,
                    f"{old_team} (order {old['order']})",
                    f"{team} (order {d['order']})",
                )
            )
        for uid, was in self.orig_by_uid.items():
            if uid in current_uids:
                continue
            old = leagues.unpack_row(was)
            code = self._comp_code(old["competition"])
            old_team = self.team_names.get(old["team_id"], f"TEAM {old['team_id']}")
            rows.append((old["team_id"], f"{code} (removed)", old_team, "-"))
        return rows

    def save(self) -> dict:
        self._require()
        if self._dirty_count() == 0:
            return {**self._payload(), "ok": True, "written": [], "failed": [], "nothing_to_save": True}

        name = self.source_name
        if not os.access(self.source_path, os.W_OK):
            return {**self._payload(), "ok": False, "written": [], "failed": [f"{name}: not writable"]}

        report_rows = self._report_rows()
        blob = b"".join(bytes(raw) for _uid, raw in self.rows)
        payload = leagues.pack_rows([bytes(raw) for _uid, raw in self.rows], self.prefix)
        backup_dir = settings.backups_dir()
        try:
            Cpk2019(self.source_path).patch("CompetitionEntry", payload, backup_dir=backup_dir)
            back, _prefix = Cpk2019(self.source_path).read_raw("CompetitionEntry")
            if back != blob:
                raise ValueError(f"read-back mismatch ({len(back)} vs {len(blob)} bytes)")
            written = [name]
        except (OSError, KeyError, ValueError) as exc:
            return {
                **self._payload(),
                "ok": False,
                "written": [],
                "failed": [f"{name}: {exc}"],
                "backup_dir": backup_dir,
            }

        for uid, raw in self.rows:
            self.orig_by_uid[uid] = bytes(raw)
        _backups.prune_backups(os.path.join(backup_dir, "pes2019"), settings.load()["max_backups"])
        report_path = _backups.write_change_report(backup_dir, "PES 2019 leagues", written, report_rows)
        running = _proc.game_running(GAME_EXES)
        return {
            **self._payload(),
            "ok": True,
            "written": written,
            "failed": [],
            "backup_dir": backup_dir,
            "report_path": report_path,
            "game_running": running,
        }
