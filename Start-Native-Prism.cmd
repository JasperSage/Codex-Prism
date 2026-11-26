@echo off
setlocal
title Codex Prism
if not exist "%~dp0native\Start-Native.ps1" (
  echo Extract the full Prism package, then open Start-Native-Prism.cmd in the extracted folder.
  pause
  exit /b 1
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -File "%~dp0native\Start-Native.ps1"
set "TIDEGLASS_LAUNCH_EXIT=%ERRORLEVEL%"
if not "%TIDEGLASS_LAUNCH_EXIT%"=="0" (
  if exist "%LOCALAPPDATA%\Tideglass\native-launch.log" echo Log: "%LOCALAPPDATA%\Tideglass\native-launch.log"
  pause
)
exit /b %TIDEGLASS_LAUNCH_EXIT%
