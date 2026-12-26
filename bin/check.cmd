@echo off
rem bin\check.cmd - CI verification suite for Windows: codecs, fixtures, CLI, JSON-RPC, frontend build.
setlocal
pushd "%~dp0.." || exit /b 1

if defined PESFORGE_PYTHON goto explicit

python --version >nul 2>nul
if not errorlevel 1 goto run_python
py -3 --version >nul 2>nul
if not errorlevel 1 goto run_py
python3 --version >nul 2>nul
if not errorlevel 1 goto run_python3
echo PESForge: Python 3.10+ was not found on PATH. Set PESFORGE_PYTHON to your python.exe. 1>&2
popd
exit /b 9009

:explicit
"%PESFORGE_PYTHON%" tests\run_all.py
goto after_tests
:run_python
python tests\run_all.py
goto after_tests
:run_py
py -3 tests\run_all.py
goto after_tests
:run_python3
python3 tests\run_all.py

:after_tests
if errorlevel 1 (
  popd
  exit /b 1
)
if not exist "desktop\node_modules" (
  popd
  exit /b 0
)
pushd desktop
call npm run build
set "RC=%ERRORLEVEL%"
popd
popd
exit /b %RC%
