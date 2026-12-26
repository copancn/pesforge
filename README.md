<div align="center">

<img src="assets/pesforge-logo.svg" width="108" height="108" alt="PESForge Studio emblem" />

# PESForge Studio

**Cross-era Pro Evolution Soccer player & club database editor for Linux & Windows**

[![CI](https://github.com/Binz120/pesforge/actions/workflows/ci.yml/badge.svg)](https://github.com/Binz120/pesforge/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-2.2.0-f0a63f?style=flat-square&labelColor=1a1511)
![Stack](https://img.shields.io/badge/Tauri%202-React%20%2B%20Rust%20%2B%20Python-f0a63f?style=flat-square&labelColor=1a1511)
![Python](https://img.shields.io/badge/python-3.10%2B%20(stdlib%20only)-ab937c?style=flat-square&labelColor=1a1511)
![Platforms](https://img.shields.io/badge/Windows%20%7C%20Linux%20AppImage%20%C2%B7%20.deb%20%C2%B7%20.rpm%20%C2%B7%20MSI%20%C2%B7%20NSIS-ab937c?style=flat-square&labelColor=1a1511)

**English** | [简体中文](README.zh-CN.md)

Reads and surgically patches **PES 5**, **PES 6**, **PES 2015**, **PES 2019**, and **PES 2021 / SP Football Life** databases natively on Linux and Windows — no WINE tools, no temporary CPK unpacks, and zero third-party Python dependencies.

</div>

---

<p align="center">
  <img src="docs/screenshot-dark.png" width="100%" alt="PESForge Studio workspace" />
</p>

## Supported Formats

| Era / Release | Container / File | Write Mode & Safety |
|---|---|---|
| **SP Football Life / PES 2021** | CRI CPK (`@UTF` + `WESYS`) + `EDIT00000000` detection | Zero-rebuild surgical slot patching + whole/region backups & `.txt` diff |
| **PES 2019** | CRI CPK (`dt10_x64.cpk` + mounted packs via `DpFileList.bin`) | Lazy seek streaming + surgical slot patching + region backups |
| **PES 2015** | CRI CPK (`dt10.cpk` + mounted packs) | Lazy seek streaming + Players, Teams, Coaches & Assignments |
| **PES 6** | Classic option file (`KONAMI-WIN32PES6OPT`) | Automatic KONAMI block checksums & file signature recomputation |
| **PES 5** | Classic option file (`KONAMI-WIN32PES5OPT`) | Automatic KONAMI block checksums & file signature recomputation |

---

## Features

- **Modern Tauri 2 Studio UI:** Virtualized 26,000+ player roster, multi-tier OVR shield, live **6-axis PES Stat Hexagon SVG Radar** with pre-edit ghost overlay, interactive **Pitch Compatibility Map**, and offline bundled typography (*Space Grotesk*, *Plus Jakarta Sans*, *JetBrains Mono*).
- **Workflow & Batch Power:** `Ctrl+K` Command Palette, full Undo/Redo with keystroke coalescing, side-by-side Player Compare modal, multi-player Batch Edit Bar (set, add delta, scale %, country, foot, skills), and per-field/per-player revert.
- **Zero-Rebuild Surgical Writes:** Modifies only changed table byte ranges inside multi-gigabyte CPKs, paired with automatic timestamped backups, one-click In-App Restore, and readable change reports.
- **PES 2019 League Editor:** A dedicated entry on the home screen for editing league and cup rosters (`CompetitionEntry.bin`) across 80+ PES 2019 competitions — reorder clubs, swap or add teams, with read-only tournament groups and the same backup/restore safety net.
- **4 Contrast-Verified Palettes:** `amber`, `crimson`, `ice`, and `pitch` across **Dark** and **Light** modes (syncing with your desktop color-scheme preference).
- **Bilingual UI:** English and Simplified Chinese (`跟随系统 / English / 简体中文`), switchable from the Settings panel and persisted in `config.json`.
- **Scriptable Terminal CLI (`pesforge-cli`):** Search, inspect, edit, export/import CSV/TSV, transfer squads, and manage backups directly from the shell.

<details>
<summary><b>Welcome Hub Screenshot</b> — auto-discovered installs, drag-and-drop probing, and recent databases</summary>
<br />
<p align="center">
  <img src="docs/screenshot-welcome.png" width="100%" alt="PESForge Welcome Hub" />
</p>
</details>

---

## Quick Start

### Windows
```bat
bin\pesforge.cmd                         :: Launch Tauri desktop app
bin\pesforge.cmd --db "E:\Games\SP Football Life 2027"   :: Open a CPK, option file, or install folder
bin\pesforge.cmd --dev                   :: Vite hot-reload + Tauri dev shell
bin\pesforge-cli.cmd 2021 --find "Messi" :: Terminal CLI
bin\check.cmd                            :: Test suite + frontend build
```
On Windows the launchers look for `python` on `PATH` (then `py -3`), or use the
`PESFORGE_PYTHON` environment variable. Settings live in `%APPDATA%\pesforge\config.json`,
backups in `%LOCALAPPDATA%\pesforge\backups`, and installed games are auto-discovered across
local drives (`Steam\steamapps\common`, `Program Files (x86)`, `Documents\KONAMI`, …).

### Linux
```sh
./bin/pesforge                         # Launch Tauri desktop app
./bin/pesforge --db /path/to/file.cpk  # Open a CPK, option file, or install folder directly
./bin/pesforge --dev                   # Vite hot-reload + Tauri dev shell
```

### User-Local Integration
```sh
./install.sh                           # Linux: ~/.local/bin launchers + app menu entry
```
```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1   # Windows: user PATH + Start Menu shortcut
```
The Windows script takes `-Uninstall` to remove the PATH entry and shortcut again.

### Terminal CLI
```sh
./bin/pesforge-cli --help
./bin/pesforge-cli 2021 --find "Messi"
./bin/pesforge-cli 2021 --show "Messi"
./bin/pesforge2015 --find "Rooney"
./bin/pesforge --cli 2021 --find "Ronaldo"
```
The same commands work on Windows with `bin\pesforge-cli.cmd`, `bin\pesforge2015.cmd` and
`bin\pesforge.cmd --cli …`.

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+K` | Open Command Palette (jump to player or trigger actions) |
| `Ctrl+F` | Focus Roster Search |
| `Ctrl+S` | Save staged changes to database |
| `Ctrl+Z` | Undo last edit |
| `Ctrl+Shift+Z` / `Ctrl+Y` | Redo undone edit |
| `ArrowUp` / `ArrowDown` | Step focused numeric stat by `±1` (`Shift` = `±5`) |

---

## Building from Source

**Requirements:**
- Python `3.10+` (standard library only — zero pip packages required)
- Node.js `20+` & npm
- Rust toolchain
  - Linux: WebKitGTK 4.1 (`libwebkit2gtk-4.1-dev` on Debian/Ubuntu, `webkit2gtk-4.1` on Arch, `webkit2gtk4.1-devel` on Fedora)
  - Windows: MSVC build tools (`rustup target add x86_64-pc-windows-msvc`) and the WebView2 runtime (preinstalled on Windows 10/11)

```sh
cd desktop && npm install
npx tauri build --no-bundle                 # Builds the desktop binary into src-tauri/target/release
npx tauri build --bundles deb,rpm,appimage  # Linux packages
npx tauri build                             # Windows: uses tauri.windows.conf.json -> MSI + NSIS installer
```

---

## Verification & Documentation

```sh
./bin/check                               # Linux: Python codecs, synthetic fixtures, JSON-RPC & Vite build
```
```bat
bin\check.cmd                             :: Windows equivalent
```

- [Architecture Overview](docs/ARCHITECTURE.md) — module boundaries, JSON-RPC protocol, and write-safety invariants
- [Testing & Synthetic Fixtures](docs/testing.md) — test suite coverage and CI packaging
- [Issues & Bug Reports](https://github.com/Binz120/pesforge/issues)
