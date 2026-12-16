@echo off
setlocal
cd /d "%~dp0..\OpenTerminal" || exit /b 1
if not defined CODEX_WORK set "CODEX_WORK=%CD%\..\workspace"
".venv\Scripts\python.exe" "serve.py" run
