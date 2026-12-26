import React, { useEffect, useRef, useState } from "react";
import {
  Users,
  GitCompareArrows,
  Archive,
  FolderOpen,
  Settings,
  Sun,
  Moon,
  Monitor,
  Command,
  Languages,
} from "lucide-react";
import type { ConfigAndTheme } from "../types";
import { useI18n } from "../i18n";

interface ActivityRailProps {
  loaded: boolean;
  checkedCount: number;
  compareOpen: boolean;
  backupsOpen: boolean;
  importOpen: boolean;
  themeState: ConfigAndTheme | null;
  onOpenImport: () => void;
  onOpenCompare: () => void;
  onOpenBackups: () => void;
  onOpenCommandPalette: () => void;
  onUpdateConfig: (changes: Record<string, unknown>) => void;
}

const PALETTE_SWATCH: Record<string, string> = {
  forge: "#ceac7c",
  amber: "#f0a63f",
  crimson: "#f2586e",
  ice: "#52c7f2",
  pitch: "#5cd995",
};

const LANG_OPTIONS = [
  { id: "auto", label: "Follow System" },
  { id: "en", label: "English" },
  { id: "zh", label: "简体中文" },
];

export const ActivityRail: React.FC<ActivityRailProps> = ({
  loaded,
  checkedCount,
  compareOpen,
  backupsOpen,
  importOpen,
  themeState,
  onOpenImport,
  onOpenCompare,
  onOpenBackups,
  onOpenCommandPalette,
  onUpdateConfig,
}) => {
  const { t, tl } = useI18n();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [settingsOpen]);

  const currentMode = (themeState?.config.mode || "").toLowerCase();
  const currentLang = (themeState?.config.lang || "auto").toLowerCase();

  return (
    <nav
      className="flex w-12 shrink-0 flex-col items-center justify-between border-r py-2"
      style={{
        backgroundColor: "var(--pf-panel)",
        borderColor: "var(--pf-line)",
      }}
      aria-label={t("Workspace navigation")}
    >
      {/* Top primary tools */}
      <div className="flex flex-col items-center gap-1 w-full">
        {/* Roster & Editor (Active view) */}
        <div
          className="relative flex w-full items-center justify-center py-2"
          style={{
            backgroundColor: !compareOpen && !backupsOpen && !importOpen ? "var(--pf-sel)" : "transparent",
            borderLeft: !compareOpen && !backupsOpen && !importOpen ? "2px solid var(--pf-accent)" : "2px solid transparent",
            color: !compareOpen && !backupsOpen && !importOpen ? "var(--pf-accent_text)" : "var(--pf-dim)",
          }}
          title={
            checkedCount > 0
              ? t("Roster & Player Inspector ({n} ticked for batch edit)", { n: checkedCount })
              : t("Roster & Player Inspector")
          }
        >
          <Users className="h-[18px] w-[18px]" />
          {checkedCount > 0 && (
            <span
              className="absolute right-1.5 top-1 rounded-full px-1 text-[9px] font-mono font-bold leading-tight"
              style={{ backgroundColor: "var(--pf-accent)", color: "var(--pf-ink)" }}
            >
              {checkedCount}
            </span>
          )}
        </div>

        <button
          onClick={onOpenImport}
          className="flex w-full items-center justify-center py-2 transition-colors hover:bg-[var(--pf-hover)] cursor-pointer"
          style={{
            color: importOpen ? "var(--pf-accent_text)" : "var(--pf-dim)",
            backgroundColor: importOpen ? "var(--pf-sel)" : "transparent",
            borderLeft: importOpen ? "2px solid var(--pf-accent)" : "2px solid transparent",
          }}
          title={t("Open / Switch Database (Ctrl+O)")}
          aria-label={t("Open database")}
        >
          <FolderOpen className="h-[18px] w-[18px]" />
        </button>

        {loaded && (
          <>
            <button
              onClick={onOpenCompare}
              className="flex w-full items-center justify-center py-2 transition-colors hover:bg-[var(--pf-hover)] cursor-pointer"
              style={{
                color: compareOpen ? "var(--pf-accent_text)" : "var(--pf-dim)",
                backgroundColor: compareOpen ? "var(--pf-sel)" : "transparent",
                borderLeft: compareOpen ? "2px solid var(--pf-accent)" : "2px solid transparent",
              }}
              title={t("Compare Players Side-by-Side")}
              aria-label={t("Compare players")}
            >
              <GitCompareArrows className="h-[18px] w-[18px]" />
            </button>

            <button
              onClick={onOpenCommandPalette}
              className="flex w-full items-center justify-center py-2 transition-colors hover:bg-[var(--pf-hover)] cursor-pointer"
              style={{ color: "var(--pf-dim)" }}
              title={t("Command Palette (Ctrl+K)")}
              aria-label={t("Command Palette")}
            >
              <Command className="h-[18px] w-[18px]" />
            </button>
          </>
        )}

        <button
          onClick={onOpenBackups}
          className="flex w-full items-center justify-center py-2 transition-colors hover:bg-[var(--pf-hover)] cursor-pointer"
          style={{
            color: backupsOpen ? "var(--pf-accent_text)" : "var(--pf-dim)",
            backgroundColor: backupsOpen ? "var(--pf-sel)" : "transparent",
            borderLeft: backupsOpen ? "2px solid var(--pf-accent)" : "2px solid transparent",
          }}
          title={t("Backups & Restore")}
          aria-label={t("Backups")}
        >
          <Archive className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* Bottom Settings Popover */}
      <div className="relative w-full flex justify-center" ref={popRef}>
        <button
          onClick={() => setSettingsOpen((v) => !v)}
          className="flex w-full items-center justify-center py-2 transition-colors hover:bg-[var(--pf-hover)] cursor-pointer"
          style={{
            color: settingsOpen ? "var(--pf-accent_text)" : "var(--pf-dim)",
            backgroundColor: settingsOpen ? "var(--pf-sel)" : "transparent",
          }}
          title={t("Theme, Palette & Backup Settings")}
          aria-label={t("Settings")}
        >
          <Settings className="h-[18px] w-[18px]" />
        </button>

        {settingsOpen && themeState && (
          <div
            className="absolute bottom-0 left-12 z-50 w-72 rounded-md border p-3.5 shadow-2xl"
            style={{
              backgroundColor: "var(--pf-panel2)",
              borderColor: "var(--pf-line_strong)",
            }}
          >
            <div
              className="text-[11px] font-bold uppercase tracking-wider mb-3"
              style={{ color: "var(--pf-accent_text)" }}
            >
              {t("Appearance & Studio")}
            </div>

            {/* Language */}
            <div className="mb-3">
              <label className="flex items-center gap-1.5 text-[11px] font-medium mb-1.5" style={{ color: "var(--pf-dim)" }}>
                <Languages className="h-3 w-3" />
                {t("Language")}
              </label>
              <div
                className="grid grid-cols-3 rounded p-0.5 border"
                style={{ backgroundColor: "var(--pf-bg)", borderColor: "var(--pf-line)" }}
              >
                {LANG_OPTIONS.map(({ id, label }) => {
                  const active = currentLang === id;
                  return (
                    <button
                      key={id}
                      onClick={() => onUpdateConfig({ lang: id })}
                      className="flex items-center justify-center rounded py-1 text-xs font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? "var(--pf-accent)" : "transparent",
                        color: active ? "var(--pf-ink)" : "var(--pf-dim)",
                      }}
                      title={t(label)}
                    >
                      {t(label)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme Mode */}
            <div className="mb-3">
              <label className="block text-[11px] font-medium mb-1.5" style={{ color: "var(--pf-dim)" }}>
                {t("Color Mode")}
              </label>
              <div
                className="grid grid-cols-3 rounded p-0.5 border"
                style={{ backgroundColor: "var(--pf-bg)", borderColor: "var(--pf-line)" }}
              >
                {[
                  { id: "", label: t("System"), Icon: Monitor },
                  { id: "dark", label: t("Dark"), Icon: Moon },
                  { id: "light", label: t("Light"), Icon: Sun },
                ].map(({ id, label, Icon }) => {
                  const active = currentMode === id;
                  return (
                    <button
                      key={label}
                      onClick={() => onUpdateConfig({ mode: id })}
                      className="flex items-center justify-center gap-1 rounded py-1 text-xs font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? "var(--pf-accent)" : "transparent",
                        color: active ? "var(--pf-ink)" : "var(--pf-dim)",
                      }}
                    >
                      <Icon className="h-3 w-3" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Palette */}
            <div className="mb-3">
              <label className="block text-[11px] font-medium mb-1.5" style={{ color: "var(--pf-dim)" }}>
                {t("Studio Palette")}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {themeState.palettes.map((p) => {
                  const active = themeState.palette === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => onUpdateConfig({ theme: p.id })}
                      className="flex items-center gap-2 rounded border px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: active ? "var(--pf-sel)" : "var(--pf-bg)",
                        borderColor: active ? "var(--pf-accent)" : "var(--pf-line)",
                        color: "var(--pf-fg)",
                      }}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: PALETTE_SWATCH[p.id] || "#ceac7c" }}
                      />
                      {tl(p.label)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Backups & Blank slots */}
            <div className="space-y-2.5 border-t pt-2.5" style={{ borderColor: "var(--pf-line)" }}>
              <div className="flex items-center justify-between">
                <span className="text-xs" style={{ color: "var(--pf-dim)" }}>
                  {t("Keep backups (0 = all)")}
                </span>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={themeState.config.max_backups}
                  onChange={(e) =>
                    onUpdateConfig({ max_backups: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-16 rounded border px-2 py-0.5 text-right text-xs tabular-nums outline-none"
                  style={{
                    backgroundColor: "var(--pf-bg)",
                    borderColor: "var(--pf-line_strong)",
                    color: "var(--pf-fg)",
                  }}
                />
              </div>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs" style={{ color: "var(--pf-dim)" }}>
                  {t("Hide blank player slots")}
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(themeState.config.hide_blank_slots)}
                  onChange={(e) => onUpdateConfig({ hide_blank_slots: e.target.checked })}
                  className="accent-[var(--pf-accent)]"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};
