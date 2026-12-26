<div align="center">

<img src="assets/pesforge-logo.svg" width="108" height="108" alt="PESForge Studio 徽标" />

# PESForge Studio

**跨代实况足球球员与俱乐部数据库编辑器 · 支持 Linux 与 Windows**

[![CI](https://github.com/Binz120/pesforge/actions/workflows/ci.yml/badge.svg)](https://github.com/Binz120/pesforge/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-2.2.0-f0a63f?style=flat-square&labelColor=1a1511)
![Stack](https://img.shields.io/badge/Tauri%202-React%20%2B%20Rust%20%2B%20Python-f0a63f?style=flat-square&labelColor=1a1511)
![Python](https://img.shields.io/badge/python-3.10%2B%20(stdlib%20only)-ab937c?style=flat-square&labelColor=1a1511)
![Platforms](https://img.shields.io/badge/Windows%20%7C%20Linux%20AppImage%20%C2%B7%20.deb%20%C2%B7%20.rpm%20%C2%B7%20MSI%20%C2%B7%20NSIS-ab937c?style=flat-square&labelColor=1a1511)

**English** | 简体中文

原生读写并精准修改 **PES 5**、**PES 6**、**PES 2015**、**PES 2019** 以及 **PES 2021 / SP Football Life** 数据库 —— 无需 WINE 工具，不临时解包 CPK，且不依赖任何第三方 Python 库。

</div>

---

<p align="center">
  <img src="docs/screenshot-dark.png" width="100%" alt="PESForge Studio 工作区" />
</p>

## 支持格式

| 版本 / 作品 | 容器 / 文件 | 写入方式与安全性 |
|---|---|---|
| **SP Football Life / PES 2021** | CRI CPK（`@UTF` + `WESYS`）+ `EDIT00000000` 检测 | 无需重建的精确槽位修补 + 整文件/区域备份与 `.txt` 差异报告 |
| **PES 2019** | CRI CPK（`dt10_x64.cpk` + 通过 `DpFileList.bin` 挂载的包） | 懒加载流式定位 + 精确槽位修补 + 区域备份 |
| **PES 2015** | CRI CPK（`dt10.cpk` + 挂载包） | 懒加载流式定位 + 支持球员、球队、教练与分配关系 |
| **PES 6** | 经典存档文件（`KONAMI-WIN32PES6OPT`） | 自动重算 KONAMI 块校验和与文件签名 |
| **PES 5** | 经典存档文件（`KONAMI-WIN32PES5OPT`） | 自动重算 KONAMI 块校验和与文件签名 |

---

## 功能特性

- **现代 Tauri 2 桌面界面：** 虚拟化的 26,000+ 球员列表、带多档配色的 OVR 盾牌、带编辑前残影叠加的实时 **6 轴 PES 属性六边形 SVG 雷达图**、可交互的 **场上位置适配图**，以及内置离线字体（*Space Grotesk*、*Plus Jakarta Sans*、*JetBrains Mono*）。
- **高效的工作流与批量编辑：** `Ctrl+K` 命令面板、带按键合并的完整撤销/重做、并排球员对比弹窗、多球员批量编辑栏（设为、加减差值、按百分比缩放、国籍、惯用脚、技能），并支持按字段/按球员单独恢复。
- **零重建精准写入：** 仅修改数 GB 级 CPK 中发生变化的表字节区间，并自动生成带时间戳的备份、内置一键恢复，以及可读的变更报告。
- **PES 2019 联赛编辑器：** 首页底部新增入口，可编辑 80 多项赛事的联赛 / 杯赛球队名单（`CompetitionEntry.bin`）：调整顺位、替换、添加或移除球队，赛制分组只读展示，同样享有备份与恢复保护。
- **中文界面：** 界面语言支持 `跟随系统 / English / 简体中文`（位于左下角设置面板），选择结果会持久化保存。
- **4 套对比度达标的配色主题：** `amber`、`crimson`、`ice`、`pitch`，均支持 **深色** 与 **浅色** 模式（跟随系统配色偏好）。
- **可脚本化的终端 CLI（`pesforge-cli`）：** 可直接在命令行搜索、查看、编辑、导出/导入 CSV/TSV、转会球队，以及管理备份。

<details>
<summary><b>欢迎页截图</b> —— 自动探测的安装目录、拖放探测与最近打开数据库</summary>
<br />
<p align="center">
  <img src="docs/screenshot-welcome.png" width="100%" alt="PESForge 欢迎页" />
</p>
</details>

<p align="center">
  <img src="docs/screenshot-zh-skills.png" width="100%" alt="PESForge 中文界面 —— 球员技能与比赛风格（PES 2019）" />
</p>
<p align="center"><sub><b>中文界面</b> —— 球员技能与比赛风格页（PES 2019 · 浅色主题）</sub></p>

---

## 快速开始

### Windows
```bat
bin\pesforge.cmd                         :: 启动 Tauri 桌面程序
bin\pesforge.cmd --db "E:\Games\SP Football Life 2027"   :: 直接打开某个 CPK、存档文件或安装目录
bin\pesforge.cmd --dev                   :: Vite 热更新 + Tauri 开发壳
bin\pesforge-cli.cmd 2021 --find "Messi" :: 终端 CLI
bin\check.cmd                            :: 测试套件 + 前端构建
```
Windows 上的启动脚本会依次查找 `PATH` 中的 `python`、`py -3`，或使用 `PESFORGE_PYTHON` 环境变量。
配置保存在 `%APPDATA%\pesforge\config.json`，备份保存在 `%LOCALAPPDATA%\pesforge\backups`，
并会自动扫描本地各磁盘（`Steam\steamapps\common`、`Program Files (x86)`、`Documents\KONAMI` 等）中的游戏安装目录。

### Linux
```sh
./bin/pesforge                         # 启动 Tauri 桌面程序
./bin/pesforge --db /path/to/file.cpk  # 直接打开某个 CPK、存档文件或安装目录
./bin/pesforge --dev                   # Vite 热更新 + Tauri 开发壳
```

### 用户级快捷启动
```sh
./install.sh                           # Linux：安装 ~/.local/bin 启动器并注册应用菜单
```
```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1   # Windows：写入用户 PATH 并创建开始菜单快捷方式
```
Windows 脚本支持 `-Uninstall`，用于移除 PATH 项与快捷方式。

### 终端 CLI
```sh
./bin/pesforge-cli --help
./bin/pesforge-cli 2021 --find "Messi"
./bin/pesforge-cli 2021 --show "Messi"
./bin/pesforge2015 --find "Rooney"
./bin/pesforge --cli 2021 --find "Ronaldo"
```
Windows 上对应的命令为 `bin\pesforge-cli.cmd`、`bin\pesforge2015.cmd` 与 `bin\pesforge.cmd --cli …`。

---

## 快捷键

| 快捷键 | 操作 |
|---|---|
| `Ctrl+K` | 打开命令面板（跳转到球员或执行操作） |
| `Ctrl+F` | 聚焦球员列表搜索框 |
| `Ctrl+S` | 将暂存的修改保存到数据库 |
| `Ctrl+Z` | 撤销上一次编辑 |
| `Ctrl+Shift+Z` / `Ctrl+Y` | 重做被撤销的编辑 |
| `ArrowUp` / `ArrowDown` | 将聚焦的数值属性增减 `±1`（按住 `Shift` 为 `±5`） |

---

## 从源码构建

**环境要求：**
- Python `3.10+`（仅使用标准库 —— 无需安装任何 pip 包）
- Node.js `20+` 与 npm
- Rust 工具链
  - Linux：WebKitGTK 4.1（Debian/Ubuntu 为 `libwebkit2gtk-4.1-dev`，Arch 为 `webkit2gtk-4.1`，Fedora 为 `webkit2gtk4.1-devel`）
  - Windows：MSVC 构建工具（`rustup target add x86_64-pc-windows-msvc`）与 WebView2 运行时（Windows 10/11 已预装）

```sh
cd desktop && npm install
npx tauri build --no-bundle                 # 将桌面可执行文件构建到 src-tauri/target/release
npx tauri build --bundles deb,rpm,appimage  # Linux 打包
npx tauri build                             # Windows：使用 tauri.windows.conf.json -> MSI + NSIS 安装包
```

---

## 验证与文档

```sh
./bin/check                               # Linux：Python 编解码、合成测试数据、JSON-RPC 与 Vite 构建
```
```bat
bin\check.cmd                             :: Windows 等效命令
```

- [架构概览](docs/ARCHITECTURE.md) —— 模块边界、JSON-RPC 协议与写入安全约束
- [测试与合成测试数据](docs/testing.md) —— 测试套件覆盖范围与 CI 打包
- [问题反馈](https://github.com/Binz120/pesforge/issues)
- [English README](README.md)
