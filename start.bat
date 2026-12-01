@echo off
echo ============================================================
echo    BIM Sign Language Translator - Quick Start
echo ============================================================
echo.

echo [0/4] Cleaning up old processes...
powershell -Command "Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force" 2>nul
timeout /t 2 /nobreak > nul

echo [1/4] Starting Backend (Flask)...
start "Backend Server" cmd /k "cd /d %~dp0backend && python app.py"
echo ✓ Backend starting on port 5000...
timeout /t 7 /nobreak > nul

echo.
echo [2/4] Starting Frontend (React + Vite)...
start "Frontend Dev Server" cmd /k "cd /d %~dp0frontend && npm run dev"
echo ✓ Frontend starting on port 8080...
timeout /t 5 /nobreak > nul

echo.
echo [3/4] Opening Browser...
timeout /t 3 /nobreak > nul
start http://localhost:8080

echo.
echo ============================================================
echo ✅ All services started successfully!
echo ============================================================
echo.
echo 🔧 Backend:  http://127.0.0.1:5000
echo 🎨 Frontend: http://localhost:8080
echo.
echo 📝 To stop: Close the command windows or press Ctrl+C
echo.
echo Press any key to close this window...
pause > nul
