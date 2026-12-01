@echo off
echo ============================================
echo CLEAN RESTART - BIM Translator Frontend
echo ============================================
echo.

REM Step 1: Kill all Node processes
echo [1/3] Killing all Node.js processes...
taskkill /F /IM node.exe 2>nul
if %ERRORLEVEL% EQU 0 (
    echo       SUCCESS: All Node processes terminated
) else (
    echo       INFO: No Node processes found
)

REM Step 2: Wait for cleanup
echo.
echo [2/3] Waiting 3 seconds for cleanup...
timeout /t 3 /nobreak >nul

REM Step 3: Verify port 8080 is free
echo.
echo [3/3] Verifying port 8080 is free...
netstat -ano | findstr :8080 >nul
if %ERRORLEVEL% EQU 0 (
    echo       WARNING: Port 8080 still occupied!
    echo.
    echo       Please manually:
    echo       1. Press Ctrl+C in all terminals running npm
    echo       2. Close all PowerShell/CMD windows
    echo       3. Run this script again
    echo.
    pause
    exit /b 1
) else (
    echo       SUCCESS: Port 8080 is FREE!
)

echo.
echo ============================================
echo Starting Frontend on Port 8080...
echo ============================================
echo.

cd frontend
npm run dev

pause
