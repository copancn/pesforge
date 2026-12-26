import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  FileArchive,
  FolderOpen,
  Loader2,
  Plus,
  Repeat2,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Trophy,
  Undo2,
  Redo2,
  X,
} from "lucide-react";
import { api } from "../api";
import type {
  LeagueCompetition,
  LeagueDiscoverResult,
  LeagueGroup,
  LeaguePayload,
  LeagueTeamInfo,
} from "../types";
import { useI18n } from "../i18n";
import {
  competitionKind,
  competitionName,
  confederationLabel,
  groupLabel,
} from "../leagueLabels";

interface LeagueEditorProps {
  initialPath?: string;
  onBack: () => void;
}

type CompFilter = "all" | "leagues" | "cups" | "continental" | "edited";

type PickerState = { mode: "replace"; index: number } | { mode: "add" };

type ConfirmState =
  | { kind: "leave" }
  | { kind: "switch"; path: string }
  | { kind: "reset" }
  | null;

function defaultCompetitionId(comps: LeagueCompetition[]): number | null {
  const nonEmpty = comps.filter((c) => c.team_count > 0);
  const domestic = nonEmpty.find(
    (c) =>
      /_D[12]_LEAGUE$/.test(c.code) || c.code.startsWith("FAKE_PES_LEAGUE")
  );
  if (domestic) return domestic.id;
  const editable = nonEmpty.find((c) => c.editable);
  const chosen = editable ?? nonEmpty[0] ?? comps[0];
  return chosen ? chosen.id : null;
}

function errText(e: unknown, tr: (s: string) => string): string {
  let s = typeof e === "string" ? e : e instanceof Error ? e.message : String(e);
  s = s.replace(/^Error:\s*/, "").trim();
  return tr(s);
}

function teamInitials(name: string): string {
  const words = name.trim().split(/[\s-]+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

const GROUP_KEY = (g: { stage: number; group: number }) => `${g.stage}:${g.group}`;

export const LeagueEditor: React.FC<LeagueEditorProps> = ({ initialPath, onBack }) => {
  const { t, lang } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;

  const [discover, setDiscover] = useState<LeagueDiscoverResult | null>(null);
  const [payload, setPayload] = useState<LeaguePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "info" | "err"; text: string } | null>(null);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeGroupKey, setActiveGroupKey] = useState("0:0");
  const [compQuery, setCompQuery] = useState("");
  const [compFilter, setCompFilter] = useState<CompFilter>("all");
  const [picker, setPicker] = useState<PickerState | null>(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const startedRef = useRef(false);
  const pickerInputRef = useRef<HTMLInputElement | null>(null);

  const applyPayload = useCallback((res: LeaguePayload, defaultSelect = false) => {
    setPayload(res);
    setSelectedId((prev) => {
      if (defaultSelect || prev === null || !res.competitions.some((c) => c.id === prev)) {
        return defaultCompetitionId(res.competitions);
      }
      return prev;
    });
  }, []);

  const loadPath = useCallback(
    async (path: string) => {
      setLoading(true);
      setError(null);
      setNotice(null);
      setPicker(null);
      try {
        const res = await api.leagueLoad(path);
        setActiveGroupKey("");
        applyPayload(res, true);
      } catch (e) {
        setError(errText(e, tRef.current));
      } finally {
        setLoading(false);
      }
    },
    [applyPayload]
  );

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    api
      .leagueDiscover()
      .then(setDiscover)
      .catch(() => {});
    if (initialPath) {
      loadPath(initialPath).catch(() => {});
    }
  }, [initialPath, loadPath]);

  const selectedComp = useMemo(
    () => payload?.competitions.find((c) => c.id === selectedId) ?? null,
    [payload, selectedId]
  );

  const activeGroup: LeagueGroup | null = useMemo(() => {
    if (!selectedComp || selectedComp.groups.length === 0) return null;
    const hit = selectedComp.groups.find((g) => GROUP_KEY(g) === activeGroupKey);
    return hit ?? selectedComp.groups[0];
  }, [selectedComp, activeGroupKey]);

  useEffect(() => {
    if (!selectedComp) return;
    if (selectedComp.groups.length === 0) {
      setActiveGroupKey("");
      return;
    }
    setActiveGroupKey((prev) =>
      selectedComp.groups.some((g) => GROUP_KEY(g) === prev)
        ? prev
        : GROUP_KEY(selectedComp.groups[0])
    );
  }, [selectedComp]);

  const runAction = useCallback(
    async (fn: () => Promise<LeaguePayload>) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fn();
        applyPayload(res);
      } catch (e) {
        setError(errText(e, tRef.current));
      } finally {
        setBusy(false);
      }
    },
    [applyPayload]
  );

  const handleUndo = useCallback(() => {
    if (!payload?.state.can_undo) return;
    setNotice(null);
    runAction(() => api.leagueUndo()).catch(() => {});
  }, [payload, runAction]);

  const handleRedo = useCallback(() => {
    if (!payload?.state.can_redo) return;
    setNotice(null);
    runAction(() => api.leagueRedo()).catch(() => {});
  }, [payload, runAction]);

  const handleSave = useCallback(async () => {
    if (saving || !payload?.state.loaded) return;
    if (payload.state.dirty_count === 0) {
      setNotice({ kind: "info", text: tRef.current("There are no unsaved league changes") });
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.leagueSave();
      setPayload({ state: res.state, competitions: res.competitions, teams: res.teams });
      if (!res.ok) {
        setNotice({
          kind: "err",
          text: tRef.current("Save failed: {errs}", { errs: res.failed.join("; ") }),
        });
      } else {
        const warn = res.game_running
          ? tRef.current(" (Game is running — restart game to reload) ")
          : "";
        setNotice({
          kind: "ok",
          text: tRef.current("Saved league table to {files} · verified on disk{warn}", {
            files: res.written.join(", "),
            warn,
          }),
        });
      }
    } catch (e) {
      setNotice({
        kind: "err",
        text: tRef.current("Save failed: {errs}", { errs: errText(e, tRef.current) }),
      });
    } finally {
      setSaving(false);
    }
  }, [payload, saving]);

  const leave = useCallback(() => {
    setConfirm(null);
    api.leagueUnload().catch(() => {});
    setPayload(null);
    setSelectedId(null);
    setActiveGroupKey("0:0");
    setNotice(null);
    setError(null);
    setPicker(null);
    onBack();
  }, [onBack]);

  const requestBack = useCallback(() => {
    if (payload?.state.loaded && payload.state.dirty_count > 0) {
      setConfirm({ kind: "leave" });
    } else {
      leave();
    }
  }, [payload, leave]);

  const requestSwitch = useCallback(
    (path: string) => {
      if (payload?.state.loaded && payload.state.dirty_count > 0) {
        setConfirm({ kind: "switch", path });
      } else {
        loadPath(path).catch(() => {});
      }
    },
    [payload, loadPath]
  );

  const confirmDiscard = useCallback(() => {
    const action = confirm;
    if (!action) return;
    setConfirm(null);
    if (action.kind === "leave") {
      leave();
    } else if (action.kind === "switch") {
      loadPath(action.path).catch(() => {});
    } else if (action.kind === "reset") {
      setNotice(null);
      runAction(async () => {
        const res = await api.leagueReset();
        setNotice({
          kind: "info",
          text: tRef.current("League tables reloaded from disk"),
        });
        return res;
      }).catch(() => {});
    }
  }, [confirm, leave, loadPath, runAction]);

  const pickFolder = useCallback(async () => {
    const selected = await openDialog({
      title: tRef.current("Select a PES 2019 game install, Data/ or download/ folder"),
      defaultPath: discover?.start_folder,
      multiple: false,
      directory: true,
    });
    if (typeof selected === "string" && selected) {
      requestSwitch(selected);
    }
  }, [discover, requestSwitch]);

  const pickFile = useCallback(async () => {
    const selected = await openDialog({
      title: tRef.current("Select the PES 2019 dt10_x64.cpk or a mounted dt80 pack"),
      defaultPath: discover?.start_folder,
      multiple: false,
      directory: false,
      filters: [
        { name: tRef.current("PES Databases"), extensions: ["cpk"] },
        { name: tRef.current("All Files"), extensions: ["*"] },
      ],
    });
    if (typeof selected === "string" && selected) {
      requestSwitch(selected);
    }
  }, [discover, requestSwitch]);

  // Keyboard shortcuts while the league editor is open
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirm || picker) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === "s") {
        e.preventDefault();
        handleSave().catch(() => {});
      } else if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirm, picker, handleSave, handleUndo, handleRedo]);

  useEffect(() => {
    if (picker) {
      const id = window.setTimeout(() => pickerInputRef.current?.focus(), 30);
      return () => window.clearTimeout(id);
    }
  }, [picker]);

  const filteredComps = useMemo(() => {
    const q = compQuery.trim().toLowerCase();
    return (payload?.competitions ?? []).filter((c) => {
      const kind = competitionKind(c.code);
      if (compFilter === "edited" && !c.edited) return false;
      if (compFilter === "leagues" && kind !== "league") return false;
      if (compFilter === "cups" && kind !== "cup") return false;
      if (compFilter === "continental" && kind !== "continental") return false;
      if (q) {
        const hay = `${c.code} ${competitionName(c.code, lang)} ${c.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payload, compQuery, compFilter, lang]);

  const pickerTeams = useMemo(() => {
    const all = payload?.teams ?? [];
    if (!activeGroup) return [];
    const taken = new Set(activeGroup.teams.map((x) => x.team_id));
    const q = pickerQuery.trim().toLowerCase();
    const out: LeagueTeamInfo[] = [];
    for (const team of all) {
      if (taken.has(team.id)) continue;
      if (q) {
        const hay = `${team.name} ${team.short} ${team.id}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      out.push(team);
    }
    return out;
  }, [payload, activeGroup, pickerQuery]);

  const confirmPick = useCallback(
    (teamId: number) => {
      const comp = selectedComp;
      const group = activeGroup;
      const state = picker;
      if (!comp || !group || !state) return;
      setPicker(null);
      if (state.mode === "add") {
        runAction(() => api.leagueAdd(comp.id, group.stage, group.group, teamId)).catch(() => {});
      } else {
        runAction(() =>
          api.leagueReplace(comp.id, group.stage, group.group, state.index, teamId)
        ).catch(() => {});
      }
    },
    [selectedComp, activeGroup, picker, runAction]
  );

  const moveTeam = useCallback(
    (index: number, delta: number) => {
      if (!selectedComp || !activeGroup) return;
      setNotice(null);
      runAction(() =>
        api.leagueMove(selectedComp.id, activeGroup.stage, activeGroup.group, index, delta)
      ).catch(() => {});
    },
    [selectedComp, activeGroup, runAction]
  );

  const removeTeam = useCallback(
    (index: number) => {
      if (!selectedComp || !activeGroup) return;
      setNotice(null);
      runAction(() =>
        api.leagueRemove(selectedComp.id, activeGroup.stage, activeGroup.group, index)
      ).catch(() => {});
    },
    [selectedComp, activeGroup, runAction]
  );

  const loaded = Boolean(payload?.state.loaded);
  const state = payload?.state;

  const filterChips: { id: CompFilter; label: string }[] = [
    { id: "all", label: t("All") },
    { id: "leagues", label: t("Leagues") },
    { id: "cups", label: t("Cups") },
    { id: "continental", label: t("Continental & National") },
    { id: "edited", label: t("Edited only") },
  ];

  const kindLabel = (code: string) => {
    const kind = competitionKind(code);
    if (kind === "league") return t("League");
    if (kind === "cup") return t("Cup");
    return t("Continental");
  };

  const pickerTeamName =
    picker?.mode === "replace" && activeGroup
      ? activeGroup.teams[picker.index]?.name ?? ""
      : "";

  return (
    <div
      className="flex flex-1 min-w-0 min-h-0 flex-col"
      style={{ backgroundColor: "var(--pf-bg)", color: "var(--pf-fg)" }}
    >
      {/* Toolbar */}
      <div
        className="flex h-12 shrink-0 items-center gap-2 border-b px-3"
        style={{ backgroundColor: "var(--pf-panel)", borderColor: "var(--pf-line)" }}
      >
        <button
          onClick={requestBack}
          className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer hover:brightness-110"
          style={{
            backgroundColor: "var(--pf-bg)",
            borderColor: "var(--pf-line_strong)",
            color: "var(--pf-fg)",
          }}
          title={t("Back to home")}
        >
          <ArrowLeft className="h-3.5 w-3.5" style={{ color: "var(--pf-accent)" }} />
          <span>{t("Back to home")}</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <Trophy className="h-4 w-4 shrink-0" style={{ color: "var(--pf-accent)" }} />
          <span
            className="font-display text-[13px] font-bold tracking-tight truncate"
            style={{ color: "var(--pf-fg)" }}
          >
            {t("PES 2019 League Editor")}
          </span>
          <span
            className="hidden sm:inline rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest border shrink-0"
            style={{
              backgroundColor: "color-mix(in srgb, var(--pf-accent) 14%, transparent)",
              borderColor: "color-mix(in srgb, var(--pf-accent) 30%, transparent)",
              color: "var(--pf-accent_text)",
            }}
          >
            PES 2019
          </span>
        </div>

        {loaded && state && (
          <>
            <div
              className="hidden xl:flex flex-1 justify-center min-w-0 text-[11px] font-mono"
              style={{ color: "var(--pf-dim)" }}
              title={`${state.game_dir} · ${state.source_pack_path}`}
            >
              <span className="truncate max-w-[420px]">
                {t("Effective table: {pack} · {n} packs scanned", {
                  pack: state.source_pack,
                  n: state.pack_count,
                })}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              {state.dirty_count > 0 && (
                <span
                  className="hidden md:flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium tabular-nums"
                  style={{
                    backgroundColor: "var(--pf-dirty)",
                    borderColor: "var(--pf-line_strong)",
                    color: "var(--pf-accent_text)",
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: "var(--pf-accent)" }}
                  />
                  {t("{n} unsaved edit(s)", { n: state.dirty_count })}
                </span>
              )}

              <button
                onClick={() => pickFolder().catch(() => {})}
                disabled={loading || saving}
                className="flex h-7 w-7 items-center justify-center rounded border cursor-pointer hover:bg-[var(--pf-hover)] disabled:opacity-40"
                style={{
                  backgroundColor: "var(--pf-bg)",
                  borderColor: "var(--pf-line)",
                  color: "var(--pf-dim)",
                }}
                title={t("Choose another PES 2019 folder")}
                aria-label={t("Choose another PES 2019 folder")}
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FolderOpen className="h-3.5 w-3.5" />
                )}
              </button>

              <div
                className="flex items-center rounded border overflow-hidden"
                style={{ borderColor: "var(--pf-line)", backgroundColor: "var(--pf-bg)" }}
              >
                <button
                  onClick={handleUndo}
                  disabled={!state.can_undo || busy || saving}
                  className="flex h-7 w-7 items-center justify-center transition-colors disabled:opacity-35 hover:bg-[var(--pf-hover)] cursor-pointer disabled:cursor-default"
                  style={{ color: "var(--pf-fg)" }}
                  title={
                    state.can_undo
                      ? t("Undo: {desc} (Ctrl+Z)", { desc: state.undo_desc })
                      : t("Nothing to undo")
                  }
                  aria-label={t("Undo")}
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <div className="h-3.5 w-px" style={{ backgroundColor: "var(--pf-line)" }} />
                <button
                  onClick={handleRedo}
                  disabled={!state.can_redo || busy || saving}
                  className="flex h-7 w-7 items-center justify-center transition-colors disabled:opacity-35 hover:bg-[var(--pf-hover)] cursor-pointer disabled:cursor-default"
                  style={{ color: "var(--pf-fg)" }}
                  title={
                    state.can_redo
                      ? t("Redo: {desc} (Ctrl+Y)", { desc: state.redo_desc })
                      : t("Nothing to redo")
                  }
                  aria-label={t("Redo")}
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                onClick={() => (state.dirty_count > 0 ? setConfirm({ kind: "reset" }) : undefined)}
                disabled={state.dirty_count === 0 || busy || saving}
                className="flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer disabled:opacity-40 disabled:cursor-default hover:bg-[var(--pf-hover)]"
                style={{
                  backgroundColor: "var(--pf-bg)",
                  borderColor: "var(--pf-line)",
                  color: "var(--pf-dim)",
                }}
                title={t("Reload the league tables from disk")}
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden md:inline">{t("Reset")}</span>
              </button>

              <button
                onClick={() => handleSave().catch(() => {})}
                disabled={state.dirty_count === 0 || busy || saving}
                className="flex items-center gap-1.5 rounded px-3 py-1.5 text-[11px] font-bold transition-all disabled:opacity-40 cursor-pointer disabled:cursor-default hover:brightness-110"
                style={{
                  backgroundColor: state.dirty_count > 0 ? "var(--pf-accent)" : "var(--pf-panel2)",
                  color: state.dirty_count > 0 ? "var(--pf-ink)" : "var(--pf-dim)",
                }}
                title={t("Save league changes to game (Ctrl+S)")}
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>{t("Save to Game")}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Body */}
      {!loaded ? (
        <div className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center p-6">
          <div
            className="w-full max-w-2xl rounded-xl border p-6 shadow-2xl"
            style={{ backgroundColor: "var(--pf-panel)", borderColor: "var(--pf-line_strong)" }}
          >
            <div className="flex items-start gap-3.5">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--pf-accent) 12%, var(--pf-bg))",
                  borderColor: "color-mix(in srgb, var(--pf-accent) 32%, transparent)",
                }}
              >
                <Trophy className="h-5 w-5" style={{ color: "var(--pf-accent)" }} />
              </div>
              <div className="min-w-0">
                <h1
                  className="font-display text-lg font-bold tracking-tight"
                  style={{ color: "var(--pf-fg)" }}
                >
                  {t("PES 2019 League Editor")}
                </h1>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--pf-dim)" }}>
                  {t(
                    "Edit league, cup and continental rosters inside PES 2019's CompetitionEntry table. Point at your PES 2019 install, its Data folder or dt10_x64.cpk."
                  )}
                </p>
              </div>
            </div>

            {loading ? (
              <div
                className="mt-5 flex items-center gap-2 rounded-xl border p-4 text-xs"
                style={{
                  backgroundColor: "var(--pf-panel2)",
                  borderColor: "var(--pf-line)",
                  color: "var(--pf-dim)",
                }}
              >
                <Loader2 className="h-4 w-4 animate-spin" style={{ color: "var(--pf-accent)" }} />
                {t("Loading league tables…")}
              </div>
            ) : (
              <>
                <div
                  className="mt-5 text-[11px] font-bold uppercase tracking-wider mb-2"
                  style={{ color: "var(--pf-dim)" }}
                >
                  {t("Detected PES 2019 installs")}
                </div>
                {!discover ? (
                  <div className="text-xs py-1" style={{ color: "var(--pf-hint)" }}>
                    {t("Scanning standard game directories…")}
                  </div>
                ) : discover.installs.length === 0 ? (
                  <div
                    className="rounded-xl border p-3 text-xs"
                    style={{
                      borderColor: "var(--pf-line)",
                      color: "var(--pf-hint)",
                      backgroundColor: "var(--pf-bg)",
                    }}
                  >
                    {t(
                      "No PES 2019 install detected. Choose your game folder or a CPK below."
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {discover.installs.map((inst) => (
                      <button
                        key={inst.game_dir}
                        onClick={() => loadPath(inst.game_dir).catch(() => {})}
                        className="w-full flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors hover:brightness-110 cursor-pointer"
                        style={{
                          backgroundColor: "var(--pf-bg)",
                          borderColor: "var(--pf-line_strong)",
                        }}
                      >
                        <div className="min-w-0">
                          <div
                            className="text-xs font-semibold truncate"
                            style={{ color: "var(--pf-fg)" }}
                          >
                            {inst.short_label} · {inst.game_dir}
                          </div>
                          {inst.filename && (
                            <div
                              className="text-[11px] truncate font-mono"
                              style={{ color: "var(--pf-hint)" }}
                            >
                              {inst.filename}
                            </div>
                          )}
                        </div>
                        <span
                          className="text-[11px] font-semibold shrink-0"
                          style={{ color: "var(--pf-accent_text)" }}
                        >
                          {t("Open →")}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 mt-5">
                  <button
                    onClick={() => pickFolder().catch(() => {})}
                    className="flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-medium cursor-pointer hover:brightness-110"
                    style={{
                      backgroundColor: "var(--pf-bg)",
                      borderColor: "var(--pf-line_strong)",
                      color: "var(--pf-fg)",
                    }}
                  >
                    <FolderOpen className="h-3.5 w-3.5" style={{ color: "var(--pf-accent)" }} />
                    {t("Choose Game Folder…")}
                  </button>
                  <button
                    onClick={() => pickFile().catch(() => {})}
                    className="flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-medium cursor-pointer hover:brightness-110"
                    style={{
                      backgroundColor: "var(--pf-bg)",
                      borderColor: "var(--pf-line_strong)",
                      color: "var(--pf-fg)",
                    }}
                  >
                    <FileArchive className="h-3.5 w-3.5" style={{ color: "var(--pf-accent)" }} />
                    {t("Choose CPK File…")}
                  </button>
                </div>
              </>
            )}

            {error && (
              <div
                className="mt-4 rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--pf-warn) 14%, var(--pf-bg))",
                  borderColor: "var(--pf-warn)",
                  color: "var(--pf-fg)",
                }}
              >
                <AlertCircle className="h-4 w-4 shrink-0" style={{ color: "var(--pf-warn)" }} />
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Competition sidebar */}
          <aside
            className="w-[280px] xl:w-[310px] shrink-0 flex flex-col border-r min-h-0"
            style={{ backgroundColor: "var(--pf-panel)", borderColor: "var(--pf-line)" }}
          >
            <div className="p-2.5 space-y-2 border-b shrink-0" style={{ borderColor: "var(--pf-line)" }}>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                  style={{ color: "var(--pf-hint)" }}
                />
                <input
                  value={compQuery}
                  onChange={(e) => setCompQuery(e.target.value)}
                  placeholder={t("Search competitions…")}
                  className="w-full rounded-lg border py-1.5 pl-8 pr-7 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--pf-bg)",
                    borderColor: "var(--pf-line_strong)",
                    color: "var(--pf-fg)",
                  }}
                />
                {compQuery && (
                  <button
                    onClick={() => setCompQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 cursor-pointer hover:brightness-125"
                    style={{ color: "var(--pf-hint)" }}
                    aria-label={t("Clear search")}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {filterChips.map((chip) => (
                  <button
                    key={chip.id}
                    onClick={() => setCompFilter(chip.id)}
                    className="rounded-full border px-2 py-0.5 text-[10px] font-medium cursor-pointer transition-colors"
                    style={{
                      backgroundColor:
                        compFilter === chip.id
                          ? "color-mix(in srgb, var(--pf-accent) 18%, var(--pf-bg))"
                          : "var(--pf-bg)",
                      borderColor:
                        compFilter === chip.id ? "var(--pf-accent)" : "var(--pf-line)",
                      color: compFilter === chip.id ? "var(--pf-accent_text)" : "var(--pf-dim)",
                    }}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-1.5 space-y-0.5">
              {filteredComps.length === 0 ? (
                <div
                  className="px-2 py-4 text-[11px] text-center"
                  style={{ color: "var(--pf-hint)" }}
                >
                  {t("No competitions match this filter.")}
                </div>
              ) : (
                filteredComps.map((comp) => {
                  const active = comp.id === selectedId;
                  return (
                    <button
                      key={comp.id}
                      onClick={() => setSelectedId(comp.id)}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left transition-colors cursor-pointer hover:bg-[var(--pf-hover)]"
                      style={{
                        backgroundColor: active ? "var(--pf-sel)" : "transparent",
                        borderLeft: active
                          ? "2px solid var(--pf-accent)"
                          : "2px solid transparent",
                      }}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="text-xs font-semibold truncate"
                          style={{ color: active ? "var(--pf-accent_text)" : "var(--pf-fg)" }}
                        >
                          {competitionName(comp.code, lang)}
                        </span>
                        {comp.edited && (
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: "var(--pf-accent)" }}
                            title={t("Modified")}
                          />
                        )}
                      </div>
                      <div
                        className="flex items-center gap-1.5 text-[10px] mt-0.5"
                        style={{ color: "var(--pf-hint)" }}
                      >
                        <span>{kindLabel(comp.code)}</span>
                        <span>·</span>
                        <span>{t("{n} teams", { n: comp.team_count })}</span>
                        {comp.groups.length > 1 && (
                          <>
                            <span>·</span>
                            <span>{t("{n} groups", { n: comp.groups.length })}</span>
                          </>
                        )}
                        {comp.team_count > 0 && !comp.editable && (
                          <>
                            <span>·</span>
                            <span>{t("Read-only")}</span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Main panel */}
          <main className="flex-1 min-w-0 min-h-0 flex flex-col">
            {!selectedComp ? (
              <div
                className="flex-1 flex items-center justify-center text-xs"
                style={{ color: "var(--pf-hint)" }}
              >
                {t("Select a competition on the left to view its teams.")}
              </div>
            ) : (
              <>
                <div
                  className="shrink-0 border-b px-4 py-3"
                  style={{ borderColor: "var(--pf-line)" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2
                          className="font-display text-base font-bold tracking-tight truncate"
                          style={{ color: "var(--pf-fg)" }}
                        >
                          {competitionName(selectedComp.code, lang)}
                        </h2>
                        <span
                          className="font-mono text-[11px] truncate"
                          style={{ color: "var(--pf-hint)" }}
                        >
                          {selectedComp.code}
                        </span>
                        <span
                          className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                          style={{
                            borderColor: "var(--pf-line)",
                            backgroundColor: "var(--pf-bg)",
                            color: "var(--pf-dim)",
                          }}
                        >
                          {t("ID {n}", { n: selectedComp.id })}
                        </span>
                        <span
                          className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                          style={{
                            borderColor: "var(--pf-line)",
                            backgroundColor: "var(--pf-bg)",
                            color: "var(--pf-dim)",
                          }}
                        >
                          {confederationLabel(selectedComp.confederation, lang)}
                        </span>
                        {selectedComp.edited && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                            style={{
                              backgroundColor: "var(--pf-dirty)",
                              color: "var(--pf-accent_text)",
                            }}
                          >
                            {t("Modified")}
                          </span>
                        )}
                      </div>
                      <div
                        className="mt-1 text-[11px]"
                        style={{ color: "var(--pf-dim)" }}
                      >
                        {t("{n} teams", { n: selectedComp.team_count })}
                        {selectedComp.groups.length > 0 && !selectedComp.editable && (
                          <span> · {t("Read-only")}</span>
                        )}
                      </div>
                    </div>

                    {activeGroup?.editable && (
                      <button
                        onClick={() => {
                          setPickerQuery("");
                          setPicker({ mode: "add" });
                        }}
                        disabled={busy || saving}
                        className="shrink-0 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer hover:brightness-110 disabled:opacity-40 disabled:cursor-default"
                        style={{
                          backgroundColor: "var(--pf-accent)",
                          color: "var(--pf-ink)",
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t("Add Team")}
                      </button>
                    )}
                  </div>

                  {selectedComp.groups.length > 1 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {selectedComp.groups.map((g) => {
                        const key = GROUP_KEY(g);
                        const on = activeGroup === g;
                        return (
                          <button
                            key={key}
                            onClick={() => setActiveGroupKey(key)}
                            className="rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors"
                            style={{
                              backgroundColor: on
                                ? "color-mix(in srgb, var(--pf-accent) 16%, var(--pf-bg))"
                                : "var(--pf-bg)",
                              borderColor: on ? "var(--pf-accent)" : "var(--pf-line)",
                              color: on ? "var(--pf-accent_text)" : "var(--pf-dim)",
                            }}
                          >
                            {groupLabel(g.stage, g.group, lang)}
                            <span className="ml-1 opacity-70">({g.teams.length})</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {!activeGroup ? (
                  <div
                    className="flex-1 flex items-center justify-center text-xs"
                    style={{ color: "var(--pf-hint)" }}
                  >
                    {t("No teams in this group.")}
                  </div>
                ) : (
                  <>
                    {!activeGroup.editable && (
                      <div
                        className="shrink-0 flex items-center gap-2 border-b px-4 py-2 text-[11px]"
                        style={{
                          backgroundColor: "color-mix(in srgb, var(--pf-accent) 7%, transparent)",
                          borderColor: "var(--pf-line)",
                          color: "var(--pf-dim)",
                        }}
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--pf-accent)" }} />
                        <span>
                          {t(
                            "This tournament stage is managed by the competition format and is read-only here."
                          )}
                        </span>
                      </div>
                    )}

                    <div className="flex-1 min-h-0 overflow-y-auto">
                      {activeGroup.teams.length === 0 ? (
                        <div
                          className="flex flex-col items-center justify-center gap-2 py-12 text-xs"
                          style={{ color: "var(--pf-hint)" }}
                        >
                          <span>{t("No teams in this group.")}</span>
                          {activeGroup.editable && (
                            <button
                              onClick={() => {
                                setPickerQuery("");
                                setPicker({ mode: "add" });
                              }}
                              className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium cursor-pointer hover:brightness-110"
                              style={{
                                backgroundColor: "var(--pf-panel2)",
                                borderColor: "var(--pf-line_strong)",
                                color: "var(--pf-fg)",
                              }}
                            >
                              <Plus className="h-3.5 w-3.5" style={{ color: "var(--pf-accent)" }} />
                              {t("Add Team")}
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="px-4 py-2">
                          <div
                            className="grid items-center gap-2 px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider"
                            style={{
                              gridTemplateColumns: activeGroup.editable
                                ? "34px minmax(0,1fr) 72px 116px"
                                : "34px minmax(0,1fr) 72px",
                              color: "var(--pf-hint)",
                            }}
                          >
                            <span>#</span>
                            <span>{t("Team")}</span>
                            <span>{t("ID")}</span>
                            {activeGroup.editable && <span className="text-right">{t("Actions")}</span>}
                          </div>
                          <div
                            className="rounded-xl border overflow-hidden"
                            style={{
                              backgroundColor: "var(--pf-panel)",
                              borderColor: "var(--pf-line)",
                            }}
                          >
                            {activeGroup.teams.map((row, idx) => {
                              const last = idx === activeGroup.teams.length - 1;
                              return (
                                <div
                                  key={`${row.entry_id}-${row.team_id}-${idx}`}
                                  className="grid items-center gap-2 px-2.5 py-1.5 text-xs"
                                  style={{
                                    gridTemplateColumns: activeGroup.editable
                                      ? "34px minmax(0,1fr) 72px 116px"
                                      : "34px minmax(0,1fr) 72px",
                                    borderBottom: last ? "none" : "1px solid var(--pf-line)",
                                    backgroundColor: row.edited
                                      ? "color-mix(in srgb, var(--pf-accent) 8%, transparent)"
                                      : undefined,
                                  }}
                                >
                                  <span
                                    className="font-mono text-[11px] tabular-nums"
                                    style={{ color: "var(--pf-hint)" }}
                                    title={t("Order {n}", { n: row.order })}
                                  >
                                    {idx + 1}
                                  </span>
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-[9px] font-bold"
                                      style={{
                                        backgroundColor: "var(--pf-bg)",
                                        borderColor: "var(--pf-line_strong)",
                                        color: "var(--pf-accent_text)",
                                      }}
                                    >
                                      {teamInitials(row.name)}
                                    </span>
                                    <span
                                      className="font-medium truncate"
                                      style={{ color: "var(--pf-fg)" }}
                                      title={row.name}
                                    >
                                      {row.name}
                                    </span>
                                    {row.edited && (
                                      <span
                                        className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold"
                                        style={{
                                          backgroundColor: "var(--pf-dirty)",
                                          color: "var(--pf-accent_text)",
                                        }}
                                      >
                                        {t("Edited")}
                                      </span>
                                    )}
                                  </div>
                                  <span
                                    className="font-mono text-[11px] tabular-nums"
                                    style={{ color: "var(--pf-dim)" }}
                                  >
                                    {row.team_id}
                                  </span>
                                  {activeGroup.editable && (
                                    <div className="flex items-center justify-end gap-0.5">
                                      <button
                                        onClick={() => moveTeam(row.index, -1)}
                                        disabled={idx === 0 || busy || saving}
                                        className="flex h-6 w-6 items-center justify-center rounded cursor-pointer hover:bg-[var(--pf-hover)] disabled:opacity-25 disabled:cursor-default"
                                        style={{ color: "var(--pf-dim)" }}
                                        title={t("Move up")}
                                        aria-label={t("Move up")}
                                      >
                                        <ArrowUp className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={() => moveTeam(row.index, 1)}
                                        disabled={last || busy || saving}
                                        className="flex h-6 w-6 items-center justify-center rounded cursor-pointer hover:bg-[var(--pf-hover)] disabled:opacity-25 disabled:cursor-default"
                                        style={{ color: "var(--pf-dim)" }}
                                        title={t("Move down")}
                                        aria-label={t("Move down")}
                                      >
                                        <ArrowDown className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={() => {
                                          setPickerQuery("");
                                          setPicker({ mode: "replace", index: row.index });
                                        }}
                                        disabled={busy || saving}
                                        className="flex h-6 w-6 items-center justify-center rounded cursor-pointer hover:bg-[var(--pf-hover)] disabled:opacity-25 disabled:cursor-default"
                                        style={{ color: "var(--pf-dim)" }}
                                        title={t("Replace team")}
                                        aria-label={t("Replace team")}
                                      >
                                        <Repeat2 className="h-3 w-3" />
                                      </button>
                                      <button
                                        onClick={() => removeTeam(row.index)}
                                        disabled={busy || saving}
                                        className="flex h-6 w-6 items-center justify-center rounded cursor-pointer hover:bg-[var(--pf-hover)] disabled:opacity-25 disabled:cursor-default"
                                        style={{ color: "var(--pf-warn)" }}
                                        title={t("Remove team")}
                                        aria-label={t("Remove team")}
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          {activeGroup.editable && (
                            <button
                              onClick={() => {
                                setPickerQuery("");
                                setPicker({ mode: "add" });
                              }}
                              disabled={busy || saving}
                              className="mt-2 w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed py-2 text-[11px] font-medium cursor-pointer transition-colors hover:brightness-110 disabled:opacity-40"
                              style={{
                                borderColor: "var(--pf-line_strong)",
                                color: "var(--pf-dim)",
                                backgroundColor: "transparent",
                              }}
                            >
                              <Plus className="h-3.5 w-3.5" style={{ color: "var(--pf-accent)" }} />
                              {t("Add Team")}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </main>
        </div>
      )}

      {/* Status strip */}
      <div
        className="flex h-7 shrink-0 items-center justify-between gap-3 border-t px-3 text-[11px]"
        style={{ backgroundColor: "var(--pf-panel)", borderColor: "var(--pf-line)" }}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          {error ? (
            <>
              <AlertCircle className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--pf-warn)" }} />
              <span className="truncate" style={{ color: "var(--pf-fg)" }}>
                {error}
              </span>
            </>
          ) : notice ? (
            <>
              {notice.kind === "ok" ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--pf-green)" }} />
              ) : (
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: notice.kind === "err" ? "var(--pf-warn)" : "var(--pf-accent)" }}
                />
              )}
              <span
                className="truncate"
                style={{
                  color: notice.kind === "err" ? "var(--pf-warn)" : "var(--pf-dim)",
                }}
                title={notice.text}
              >
                {notice.text}
              </span>
            </>
          ) : (
            <span className="truncate font-mono" style={{ color: "var(--pf-hint)" }}>
              {loaded && state
                ? `${state.game_dir} · ${state.source_pack}`
                : t("League editor ready — pick a PES 2019 folder to begin")}
            </span>
          )}
        </div>
        <div
          className="flex items-center gap-2 font-mono text-[10px] shrink-0"
          style={{ color: "var(--pf-hint)" }}
        >
          {loaded && state && (
            <>
              <span>
                {t("{c} competitions · {r} rows", {
                  c: state.competition_count,
                  r: state.row_count,
                })}
              </span>
              {state.dirty_count > 0 && (
                <span style={{ color: "var(--pf-accent_text)" }}>{t("Ctrl+S to save")}</span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Team picker modal */}
      {picker && selectedComp && activeGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPicker(null);
          }}
        >
          <div
            className="w-full max-w-lg rounded-xl border shadow-2xl flex flex-col max-h-[78vh]"
            style={{ backgroundColor: "var(--pf-panel)", borderColor: "var(--pf-line_strong)" }}
          >
            <div
              className="flex items-start justify-between gap-3 border-b px-4 py-3"
              style={{ borderColor: "var(--pf-line)" }}
            >
              <div className="min-w-0">
                <h3 className="text-sm font-bold" style={{ color: "var(--pf-fg)" }}>
                  {picker.mode === "add" ? t("Add Team") : t("Replace Team")}
                </h3>
                <p className="mt-0.5 text-[11px] truncate" style={{ color: "var(--pf-dim)" }}>
                  {picker.mode === "add"
                    ? t("Choose a team to add to {comp}", {
                        comp: competitionName(selectedComp.code, lang),
                      })
                    : t("Choose a replacement for {name}", { name: pickerTeamName })}
                </p>
              </div>
              <button
                onClick={() => setPicker(null)}
                className="rounded-lg border p-1 cursor-pointer hover:brightness-125"
                style={{ borderColor: "var(--pf-line)", color: "var(--pf-dim)" }}
                aria-label={t("Close")}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="p-3 pb-2 shrink-0">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                  style={{ color: "var(--pf-hint)" }}
                />
                <input
                  ref={pickerInputRef}
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder={t("Search teams by name or ID…")}
                  className="w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--pf-bg)",
                    borderColor: "var(--pf-line_strong)",
                    color: "var(--pf-fg)",
                  }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px]" style={{ color: "var(--pf-hint)" }}>
                <span>{t("Teams already in this group are hidden.")}</span>
                <span className="font-mono tabular-nums">
                  {t("{n} available", { n: pickerTeams.length })}
                </span>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-2 space-y-0.5">
              {pickerTeams.length === 0 ? (
                <div className="py-8 text-center text-xs" style={{ color: "var(--pf-hint)" }}>
                  {t("No teams match your search.")}
                </div>
              ) : (
                pickerTeams.map((team) => (
                  <button
                    key={team.id}
                    onClick={() => confirmPick(team.id)}
                    className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors cursor-pointer hover:bg-[var(--pf-hover)]"
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-[9px] font-bold"
                      style={{
                        backgroundColor: "var(--pf-bg)",
                        borderColor: "var(--pf-line_strong)",
                        color: "var(--pf-accent_text)",
                      }}
                    >
                      {teamInitials(team.name)}
                    </span>
                    <span
                      className="flex-1 text-xs font-medium truncate"
                      style={{ color: "var(--pf-fg)" }}
                    >
                      {team.name}
                    </span>
                    <span
                      className="font-mono text-[11px] tabular-nums shrink-0"
                      style={{ color: "var(--pf-hint)" }}
                    >
                      {team.id}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div
              className="flex items-center justify-end gap-2 border-t px-4 py-2.5 shrink-0"
              style={{ borderColor: "var(--pf-line)" }}
            >
              <button
                onClick={() => setPicker(null)}
                className="rounded-lg border px-3.5 py-1.5 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: "var(--pf-panel2)",
                  borderColor: "var(--pf-line_strong)",
                  color: "var(--pf-fg)",
                }}
              >
                {t("Cancel")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unsaved / reset confirmation modal */}
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
          <div
            className="w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4"
            style={{ backgroundColor: "var(--pf-panel)", borderColor: "var(--pf-line_strong)" }}
          >
            <h3 className="text-base font-bold" style={{ color: "var(--pf-fg)" }}>
              {confirm.kind === "reset"
                ? t("Discard all unsaved league changes?")
                : t("Discard {n} unsaved league change(s)?", {
                    n: payload?.state.dirty_count ?? 0,
                  })}
            </h3>
            <p className="text-xs leading-relaxed" style={{ color: "var(--pf-dim)" }}>
              {confirm.kind === "reset"
                ? t("Resetting reloads the league tables from disk and drops every pending edit.")
                : t(
                    "Your league edits are only in memory until you click Save to Game."
                  )}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirm(null)}
                className="rounded-lg border px-3.5 py-1.5 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: "var(--pf-panel2)",
                  borderColor: "var(--pf-line_strong)",
                  color: "var(--pf-fg)",
                }}
              >
                {t("Keep Editing")}
              </button>
              <button
                onClick={confirmDiscard}
                className="rounded-lg px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                style={{ backgroundColor: "var(--pf-warn)", color: "#fff" }}
              >
                {confirm.kind === "reset"
                  ? t("Reset")
                  : confirm.kind === "switch"
                  ? t("Discard & Switch")
                  : t("Discard & Leave")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
