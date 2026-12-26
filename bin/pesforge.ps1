# PESForge launcher for Windows (invoked by bin\pesforge.cmd).
#   bin\pesforge.cmd                       launch the built desktop app (or Tauri dev)
#   bin\pesforge.cmd --db <path>           open a CPK / option file / install folder directly
#   bin\pesforge.cmd --cli 2021 --find ... delegate to the terminal CLI
#   bin\pesforge.cmd --dev                 Vite hot-reload + Tauri dev shell
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$env:PESFORGE_HOME = $root
$release = Join-Path $root "desktop\src-tauri\target\release\pesforge.exe"
$all = @($args)
$rest = @($all | Select-Object -Skip 1)

if ($all.Count -gt 0 -and $all[0] -eq "--cli") {
    & (Join-Path $PSScriptRoot "pesforge-cli.cmd") @rest
    exit $LASTEXITCODE
}

if ($all.Count -gt 0 -and $all[0] -eq "--dev") {
    Push-Location (Join-Path $root "desktop")
    try { & npx tauri dev @rest; $code = $LASTEXITCODE } finally { Pop-Location }
    exit $code
}

if (Test-Path $release) {
    & $release @all
    exit $LASTEXITCODE
}

Write-Host "pesforge release binary not built yet; starting Tauri dev mode..." -ForegroundColor Yellow
Push-Location (Join-Path $root "desktop")
try { & npx tauri dev @all; $code = $LASTEXITCODE } finally { Pop-Location }
exit $code
