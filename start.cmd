@echo off
rem Windows: double-click this file, or run start.cmd
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto nonode
where npm >nul 2>nul
if errorlevel 1 goto nonode

rem npm start checks the Node version, installs on first run, builds and serves the app.
call npm start
if errorlevel 1 pause
exit /b %errorlevel%

:nonode
echo Stuck Candidates needs Node.js 24.15 or newer.
echo Install it from https://nodejs.org, then run start.cmd again.
pause
exit /b 1
