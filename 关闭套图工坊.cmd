@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0套图工作台" || (pause & exit /b 1)
set "STUDIO_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%STUDIO_NODE%" set "STUDIO_NODE=node.exe"
"%STUDIO_NODE%" start.mjs --stop
if errorlevel 1 (pause & exit /b 1)

endlocal
