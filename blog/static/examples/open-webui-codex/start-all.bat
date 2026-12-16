@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist logs mkdir logs
set "LAUNCH_DIR=%CD%"
if exist start-qwen4.bat call :service 8080 qwen4
if exist start-flashnext.bat call :service 8081 flashnext
if exist start-inkling.bat call :service 8082 inkling
call :service 8000 open-terminal
if exist start-openwebui.bat call :service 3000 openwebui
echo Open http://127.0.0.1:3000 after startup.
if defined warn echo [%date% %time%] Check existing server profiles. >>logs\startup.log
exit /b 0

:service
netstat -ano -p tcp | findstr /R /C:":%1 .*LISTENING" >nul
if errorlevel 1 (
  echo [START] %2 on %1
  powershell.exe -NoLogo -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; Start-Process -FilePath $env:ComSpec -WindowStyle Hidden -WorkingDirectory (Get-Location).Path -ArgumentList '/d /c start-%2.bat <nul >>logs\%2.log 2>&1'"
  if errorlevel 1 echo [ERROR] %2 launch failed >>logs\startup.log
  exit /b 0
)
echo [SKIP] Port %1 already in use. Leaving the listener running.
if "%2"=="open-terminal" exit /b 0
if "%2"=="openwebui" exit /b 0
powershell.exe -NoProfile -Command "$p=Get-NetTCPConnection -State Listen -LocalPort %1 -ErrorAction SilentlyContinue; foreach($item in $p){$proc=Get-CimInstance Win32_Process -Filter ('ProcessId='+$item.OwningProcess) -ErrorAction SilentlyContinue; if($proc.CommandLine -and $proc.CommandLine.Contains((Join-Path $env:LAUNCH_DIR '%2.json'))){exit 0}};exit 1"
if errorlevel 1 (
  echo [CHECK] Cannot confirm %2.json on %1. For automatic switching, close the old server and run start-all again. >>logs\startup.log
  set warn=1
) else (
  echo [OK] %2 uses the switching profile.
)
exit /b 0
