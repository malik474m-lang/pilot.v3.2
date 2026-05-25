@echo off
title TrafficBot Pro v2.0 - Desktop Mode
echo ========================================
echo   TrafficBot Pro v2.0
echo   Desktop Mode (Puppeteer + Proxy)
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

:: Install Puppeteer if needed
if not exist "node_modules\puppeteer" (
    echo Installing Puppeteer...
    npm install puppeteer
)

echo.
echo Starting Desktop application...
echo [INFO] Proxy support ENABLED
echo [INFO] Real browser automation ENABLED
echo.

npm run electron:dev
