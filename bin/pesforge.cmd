@echo off
rem PESForge desktop launcher for Windows. See bin\pesforge.ps1 for the routing.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0pesforge.ps1" %*
exit /b %ERRORLEVEL%
