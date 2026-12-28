@echo off
rem Double-click to run the website and admin panel on this computer. No internet needed.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed on this computer.
  echo The website and admin panel need it, version 20 or newer, free, from nodejs.org. It is a one-time install.
  echo To only look at the website, open index.html in the ibill-offline folder instead.
  pause
  exit /b 1
)
if "%PORT%"=="" set PORT=3000
echo Website: http://localhost:%PORT%
echo Admin:   http://localhost:%PORT%/admin
echo Keep this window open while you use the site. Close it to stop.
start "" http://localhost:%PORT%
node server.js
pause
