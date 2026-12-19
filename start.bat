@echo off
REM Start Hyper Fairy Chess (client + server)
echo Starting Hyper Fairy Chess...
echo   Client: http://localhost:5173
echo   Server: http://localhost:3001
echo.
echo Press Ctrl+C to stop both services.
echo.
set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "%~dp0"
call npx pnpm dev
