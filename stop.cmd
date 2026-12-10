@echo off
rem Windows: double-click this file, or run stop.cmd (add --force if the app stopped responding)
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto nonode

node scripts\stop.mjs %*
set result=%errorlevel%
pause
exit /b %result%

:nonode
echo Node.js is not installed, so the stop command cannot run.
echo Close the window where Stuck Candidates is running to stop it.
pause
exit /b 1
