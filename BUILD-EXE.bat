@echo off
title TrafficBot Pro v2.0 - Build EXE
echo ========================================
echo   TrafficBot Pro v2.0
echo   Building Windows Executable
echo ========================================
echo.

:: Check Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found!
    pause
    exit /b 1
)

:: Install dependencies
echo Installing dependencies...
npm install

:: Install Puppeteer
echo Installing Puppeteer...
npm install puppeteer

:: Build frontend
echo Building frontend...
npm run build

:: Build Electron app
echo Building Electron app...
npm run dist

echo.
echo ========================================
echo   Build complete!
echo   Check the 'release' folder
echo ========================================
pause
