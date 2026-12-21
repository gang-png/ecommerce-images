@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0套图工作台" || (pause & exit /b 1)
set "STUDIO_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%STUDIO_NODE%" set "STUDIO_NODE=node.exe"
"%STUDIO_NODE%" start.mjs
if errorlevel 1 (pause & exit /b 1)
if /i not "%~1"=="--no-browser" start "" "http://127.0.0.1:5771/"
endlocal
