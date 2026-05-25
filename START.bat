@echo off
title TrafficBot Pro v2.0 - Web Mode
echo ========================================
echo   TrafficBot Pro v2.0
echo   Web Mode (Browser)
echo ========================================
echo.

:: Check Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found!
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

:: Install dependencies if needed
if not exist "node_modules" (
    echo Installing dependencies...
    npm install
)

echo.
echo Starting web server...
echo Open http://localhost:5173 in your browser
echo.
echo Press Ctrl+C to stop
echo.

npm run dev
