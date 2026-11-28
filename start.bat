@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Installing dependencies...
  call npm install || goto :fail
)
echo Building...
call npm run build || goto :fail
if "%PORT%"=="" set PORT=3000
start "" /b cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:%PORT%/host"
call npm run start -w server
goto :eof
:fail
echo Something went wrong. Is Node.js 20+ installed?
pause
