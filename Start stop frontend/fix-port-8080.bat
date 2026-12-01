@echo off
REM =========================================================
REM  Smart Port 8080 Cleanup & Frontend Startup Script
REM  This script ensures port 8080 is free before starting
REM =========================================================

echo.
echo ========================================
echo   Port 8080 Cleanup Script
echo ========================================
echo.

REM Kill ALL Node.js processes (safest approach)
echo [1/3] Killing all Node.js processes...
powershell -Command "Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force" 2>nul
echo       Done!

REM Wait 2 seconds for processes to fully terminate
echo [2/3] Waiting for processes to close...
timeout /t 2 /nobreak >nul
echo       Done!

REM Verify port 8080 is free
echo [3/3] Verifying port 8080 is free...
netstat -ano | findstr :8080 >nul 2>&1
if %errorlevel% equ 0 (
    echo       WARNING: Port 8080 still in use! Forcing cleanup...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8080 ^| findstr LISTENING') do (
        powershell -Command "Stop-Process -Id %%a -Force -ErrorAction SilentlyContinue" 2>nul
    )
    timeout /t 2 /nobreak >nul
) else (
    echo       Port 8080 is FREE!
)

echo.
echo ========================================
echo   Starting Frontend on Port 8080
echo ========================================
echo.
cd frontend
npm run dev
