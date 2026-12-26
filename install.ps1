# Install PESForge for the current user on Windows (no admin required).
#
#   powershell -ExecutionPolicy Bypass -File .\install.ps1
#   powershell -ExecutionPolicy Bypass -File .\install.ps1 -Uninstall
#
# Adds <repo>\bin to the user PATH (so `pesforge`, `pesforge-cli` and `pesforge2015`
# work in new terminals) and creates a Start Menu shortcut for the desktop app.
param([switch]$Uninstall)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$bin = Join-Path $root "bin"
$startMenu = Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs"
$shortcut = Join-Path $startMenu "PESForge.lnk"
$icon = Join-Path $root "desktop\src-tauri\icons\icon.ico"

$current = [Environment]::GetEnvironmentVariable("Path", "User")
$parts = @()
if ($current) { $parts = @($current -split ';' | Where-Object { $_ -ne '' }) }
$ours = { param($p) $p.TrimEnd('\') -ieq $bin.TrimEnd('\') }

if ($Uninstall) {
    $kept = @($parts | Where-Object { -not (& $ours $_) })
    $value = if ($kept.Count -gt 0) { $kept -join ';' } else { $null }
    [Environment]::SetEnvironmentVariable("Path", $value, "User")
    if (Test-Path $shortcut) { Remove-Item $shortcut -Force }
    Write-Host "removed PESForge from the user PATH and the Start Menu (config and backups left in place)"
    exit 0
}

if (-not ($parts | Where-Object { & $ours $_ })) {
    $next = (@($parts) + $bin) -join ';'
    [Environment]::SetEnvironmentVariable("Path", $next, "User")
    Write-Host "added to user PATH: $bin  (open a new terminal to use it)"
} else {
    Write-Host "already on user PATH: $bin"
}

New-Item -ItemType Directory -Force -Path $startMenu | Out-Null
$shell = New-Object -ComObject WScript.Shell
$sc = $shell.CreateShortcut($shortcut)
$sc.TargetPath = Join-Path $bin "pesforge.cmd"
$sc.WorkingDirectory = $root
$sc.Description = "PESForge Studio - PES player & club database editor"
if (Test-Path $icon) { $sc.IconLocation = $icon }
$sc.Save()

Write-Host "installed:"
Write-Host "  app      : $bin\pesforge.cmd"
Write-Host "  cli      : $bin\pesforge-cli.cmd"
Write-Host "  pes2015  : $bin\pesforge2015.cmd"
Write-Host "  menu     : $shortcut"
