@echo off
rem Serves this folder to this computer only, and opens the game.
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  echo Python 3 is not installed. Opening the game directly instead.
  start "" index.html
  pause
  exit /b
)
echo Momo's Town is at http://localhost:8123  (close this window to stop the server)
start "" http://localhost:8123
py -3 -m http.server 8123 --bind 127.0.0.1
pause
