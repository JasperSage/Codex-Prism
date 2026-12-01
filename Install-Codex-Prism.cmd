@echo off
setlocal
title Install Codex Prism
if not exist "%~dp0native\Install-Native.ps1" (
  echo Extract the full Codex Prism package first.
  pause
  exit /b 1
)
set "PRISM_SHORTCUT_OPTION=-Interactive"
if /i "%~1"=="chatgpt" set "PRISM_SHORTCUT_OPTION=-ChatGPTShortcut"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -File "%~dp0native\Install-Native.ps1" %PRISM_SHORTCUT_OPTION%
set "TIDEGLASS_INSTALL_EXIT=%ERRORLEVEL%"
if not "%TIDEGLASS_INSTALL_EXIT%"=="0" pause
exit /b %TIDEGLASS_INSTALL_EXIT%
