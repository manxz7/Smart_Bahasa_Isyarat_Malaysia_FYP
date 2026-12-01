@echo off
echo ============================================================
echo    Restarting Backend with CORS Fix
echo ============================================================
echo.

echo [1/2] Killing any existing Python processes...
taskkill /F /IM python.exe 2>nul
timeout /t 2 /nobreak > nul
echo ✓ Old processes killed

echo.
echo [2/2] Starting fresh backend...
cd /d "%~dp0backend"
python app.py

pause
