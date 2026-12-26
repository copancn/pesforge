import { invoke } from "@tauri-apps/api/core";
import type {
  AppState,
  BulkFieldInfo,
  ConfigAndTheme,
  DiscoverResult,
  PlayerDetail,
  ProbeResult,
  QueryPlayersResult,
  SaveResult,
  BackupEntry,
  ChangeReportEntry,
  LeagueDiscoverResult,
  LeaguePayload,
  LeagueSaveResult,
} from "./types";

export async function rpc<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  return invoke<T>("rpc_call", { method, params });
}

export const api = {
  startupDb: () => invoke<string | null>("startup_db"),
  forceClose: () => invoke<void>("force_close"),
  openInFileManager: (path: string) => invoke<void>("open_in_file_manager", { path }),

  getConfigAndTheme: (desktopMode: "dark" | "light") =>
    rpc<ConfigAndTheme>("get_config_and_theme", { desktop_mode: desktopMode }),
  setConfig: (changes: Record<string, unknown>, desktopMode: "dark" | "light") =>
    rpc<ConfigAndTheme>("set_config", { changes, desktop_mode: desktopMode }),
  getState: () => rpc<AppState>("get_state"),
  discoverInstalls: () => rpc<DiscoverResult>("discover_installs"),
  probePick: (path: string) => rpc<ProbeResult>("probe_pick", { path }),
  loadDatabase: (path: string) =>
    rpc<{ state: AppState; first_index: number | null; bulk_fields: BulkFieldInfo[]; note: string }>(
      "load_database",
      { path }
    ),
  unloadDatabase: (force = false) => rpc<{ state: AppState }>("unload_database", { force }),
  queryPlayers: (params: {
    search: string;
    pos_group: string;
    edited_only: boolean;
    hide_blank: boolean;
    sort_by: string;
    sort_desc: boolean;
    offset: number;
    limit: number;
  }) => rpc<QueryPlayersResult>("query_players", params),
  setChecked: (indexes: number[], checked: boolean) =>
    rpc<{ checked_count: number; state: AppState }>("set_checked", { indexes, checked }),
  clearChecked: () => rpc<{ checked_count: number; state: AppState }>("clear_checked"),
  checkFiltered: (params: {
    search: string;
    pos_group: string;
    edited_only: boolean;
    hide_blank: boolean;
    checked: boolean;
  }) => rpc<{ checked_count: number; state: AppState }>("check_filtered", params),
  getPlayer: (index: number) => rpc<PlayerDetail>("get_player", { index }),
  editField: (index: number, key: string, value: unknown, coalesce = false) =>
    rpc<{ player: PlayerDetail; state: AppState; changed: boolean }>("edit_field", {
      index,
      key,
      value,
      coalesce,
    }),
  revertField: (index: number, key: string) =>
    rpc<{ player: PlayerDetail; state: AppState; changed: boolean }>("revert_field", {
      index,
      key,
    }),
  revertPlayer: (index: number) =>
    rpc<{ player: PlayerDetail; state: AppState; changed: boolean }>("revert_player", { index }),
  undo: (activeIndex: number | null) =>
    rpc<{ ok: boolean; desc?: string; player?: PlayerDetail | null; state: AppState }>("undo", {
      active_index: activeIndex,
    }),
  redo: (activeIndex: number | null) =>
    rpc<{ ok: boolean; desc?: string; player?: PlayerDetail | null; state: AppState }>("redo", {
      active_index: activeIndex,
    }),
  bulkApply: (field: string, op: string, amount: number, activeIndex: number | null) =>
    rpc<{ changed_players: number; total_targeted: number; player?: PlayerDetail | null; state: AppState }>(
      "bulk_apply",
      { field, op, amount, active_index: activeIndex }
    ),
  comparePlayers: (indexA: number, indexB: number) =>
    rpc<{ a: PlayerDetail; b: PlayerDetail }>("compare_players", {
      index_a: indexA,
      index_b: indexB,
    }),
  save: () => rpc<SaveResult>("save"),
  revertAll: (activeIndex: number | null) =>
    rpc<{ state: AppState; player: PlayerDetail | null }>("revert_all", {
      active_index: activeIndex,
    }),
  listBackups: () =>
    rpc<{ backup_dir: string; backups: BackupEntry[]; reports: ChangeReportEntry[] }>(
      "list_backups"
    ),
  readChangeReport: (path: string) =>
    rpc<{ path: string; content: string }>("read_change_report", { path }),
  restoreBackup: (base: string) =>
    rpc<{ restored: Record<string, unknown>; reloaded: boolean; state: AppState }>(
      "restore_backup",
      { base }
    ),

  // PES 2019 League Editor
  leagueDiscover: () => rpc<LeagueDiscoverResult>("league_discover"),
  leagueLoad: (path: string) => rpc<LeaguePayload>("league_load", { path }),
  leagueUnload: () => rpc<LeaguePayload>("league_unload"),
  leagueMove: (compId: number, stage: number, group: number, index: number, delta: number) =>
    rpc<LeaguePayload>("league_move", {
      comp_id: compId,
      stage,
      group,
      index,
      delta,
    }),
  leagueReplace: (compId: number, stage: number, group: number, index: number, teamId: number) =>
    rpc<LeaguePayload>("league_replace", {
      comp_id: compId,
      stage,
      group,
      index,
      team_id: teamId,
    }),
  leagueAdd: (compId: number, stage: number, group: number, teamId: number) =>
    rpc<LeaguePayload>("league_add", {
      comp_id: compId,
      stage,
      group,
      team_id: teamId,
    }),
  leagueRemove: (compId: number, stage: number, group: number, index: number) =>
    rpc<LeaguePayload>("league_remove", {
      comp_id: compId,
      stage,
      group,
      index,
    }),
  leagueUndo: () => rpc<LeaguePayload>("league_undo"),
  leagueRedo: () => rpc<LeaguePayload>("league_redo"),
  leagueReset: () => rpc<LeaguePayload>("league_reset"),
  leagueSave: () => rpc<LeagueSaveResult>("league_save"),
};
