@echo off
echo ============================================================
echo    Clean Start - Kill Old Processes and Start Fresh
echo ============================================================
echo.

echo [1/3] Killing all Python processes...
taskkill //F //IM python.exe 2>nul
if %ERRORLEVEL% EQU 0 (
    echo ✓ Old Python processes killed
) else (
    echo ℹ No Python processes were running
)

timeout /t 2 /nobreak > nul

echo.
echo [2/3] Starting Backend...
cd /d "%~dp0backend"

if exist "venv\Scripts\activate.bat" (
    call venv\Scripts\activate.bat
    echo ✓ Virtual environment activated
) else if exist "..\venv\Scripts\activate.bat" (
    cd ..
    call venv\Scripts\activate.bat
    cd backend
    echo ✓ Virtual environment activated
) else (
    echo ⚠ No virtual environment found, using global Python
)

start "Backend Server" cmd /k "python app.py"

echo ✓ Backend starting...
timeout /t 7 /nobreak > nul

echo.
echo [3/3] Testing backend...
curl -s http://127.0.0.1:5000/status > nul
if %ERRORLEVEL% EQU 0 (
    echo ✓ Backend is running successfully!
) else (
    echo ❌ Backend failed to start - check the backend window for errors
)

echo.
echo ============================================================
echo Backend Status:
echo ============================================================
curl -s http://127.0.0.1:5000/status
echo.
echo.
echo ============================================================
echo Next Steps:
echo ============================================================
echo 1. Keep the Backend Server window open
echo 2. Open NEW PowerShell and run:
echo      cd frontend
echo      npm run dev
echo 3. Open browser: http://localhost:5173
echo 4. Click "Turn On Camera"
echo ============================================================
pause
