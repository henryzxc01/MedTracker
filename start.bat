@echo off
title MedTracker Pro Startup Script

echo ==========================================
echo    Starting MedTracker Pro Server...
echo ==========================================
echo.

echo [1/2] Starting Express Server (Port 5000)...
start "MedTracker Backend Server" /D "%~dp0" cmd /k "node server/server.js"

echo [2/2] Opening MedTracker in default browser...
timeout /t 2 >nul

start "" "%~dp0index.html"

echo.
echo ==========================================
echo  MedTracker Started Successfully!
echo  - Backend: http://localhost:5000
echo  - Frontend: Opened index.html
echo ==========================================
echo.
pause
