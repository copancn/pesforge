@echo off
rem PESForge PES 2015 CLI for Windows: bin\pesforge2015.cmd --find "Rooney"
setlocal
set "HERE=%~dp0.."
for %%I in ("%HERE%") do set "HERE=%%~fI"
if defined PYTHONPATH (
  set "PYTHONPATH=%HERE%;%PYTHONPATH%"
) else (
  set "PYTHONPATH=%HERE%"
)

if defined PESFORGE_PYTHON (
  "%PESFORGE_PYTHON%" -m pesforge.cli.main 2015 %*
  exit /b %ERRORLEVEL%
)

set "PY="
python --version >nul 2>nul
if not errorlevel 1 set "PY=python"
if not defined PY (
  py -3 --version >nul 2>nul
  if not errorlevel 1 set "PY=py -3"
)
if not defined PY (
  python3 --version >nul 2>nul
  if not errorlevel 1 set "PY=python3"
)
if not defined PY (
  echo PESForge: Python 3.10+ was not found on PATH. Set PESFORGE_PYTHON to your python.exe. 1>&2
  exit /b 9009
)

%PY% -m pesforge.cli.main 2015 %*
exit /b %ERRORLEVEL%
