@echo off
setlocal
cd /d "%~dp0"
title The Last Night
echo.
echo  ====================================================
echo    THE LAST NIGHT  -  starting up
echo  ====================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo  Node.js is not installed yet.
  echo  Please download the LTS version from  https://nodejs.org/en/download
  echo  Install it with the default options, then double-click start.bat again.
  goto :fail
)
for /f "delims=" %%v in ('node -p "process.versions.node.split('.')[0]"') do set NODE_MAJOR=%%v
if %NODE_MAJOR% LSS 20 (
  echo  Your Node.js is too old ^(version %NODE_MAJOR%^). Version 20 or newer is needed.
  echo  Download the LTS version from  https://nodejs.org/en/download
  goto :fail
)

if not exist node_modules (
  echo  First start: installing the game ^(this takes a minute or two, internet needed^)...
  call npm ci
  if errorlevel 1 goto :fail
)
echo  Building the game screens...
call npm run build
if errorlevel 1 goto :fail

if "%PORT%"=="" set PORT=3000
echo.
echo  Opening the host screen in your browser. Keep this window open while you play.
echo  The address for the players' phones is printed below.
echo  If Windows asks about the firewall, choose "Private networks" and press Allow.
echo.
echo  First start only: the narrator voice (about 330 MB) downloads in the background.
echo  You can play right away; the browser voice reads until the new one is ready.
echo.
start "" /b cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:%PORT%/host"
call npm run start -w server
echo.
echo  The game stopped. See the messages above.
goto :fail

:fail
echo.
echo  Something went wrong. Read the message above, or see the Troubleshooting section of README.md.
pause
endlocal
