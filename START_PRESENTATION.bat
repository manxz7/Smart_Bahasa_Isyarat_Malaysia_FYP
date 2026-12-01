@echo off
REM Quick Start Script for FYP Project
REM This script will set up and start both backend and frontend

title FYP Project - Quick Start
color 0A

echo.
echo ============================================================
echo 🚀 FYP Project Quick Start
echo ============================================================
echo.

REM Check if we're in the right directory
if not exist "backend\" (
    echo ❌ Error: Run this script from the FYP root directory
    echo Current location: %cd%
    pause
    exit /b 1
)

REM Menu
:menu
cls
echo.
echo ============================================================
echo 📋 FYP Project Menu
echo ============================================================
echo.
echo 1. Start Backend Only (Python)
echo 2. Start Frontend Only (React)
echo 3. Start Both (Backend + Frontend) - RECOMMENDED
echo 4. Install Dependencies
echo 5. Check Setup Status
echo 6. Exit
echo.
set /p choice="Enter your choice (1-6): "

if "%choice%"=="1" goto start_backend
if "%choice%"=="2" goto start_frontend
if "%choice%"=="3" goto start_both
if "%choice%"=="4" goto install_deps
if "%choice%"=="5" goto check_status
if "%choice%"=="6" goto end
goto menu

:start_backend
cls
echo.
echo 🔧 Starting Backend...
echo.
cd backend
python app.py
pause
goto menu

:start_frontend
cls
echo.
echo ⚛️  Starting Frontend...
echo.
cd frontend
npm run dev
pause
goto menu

:start_both
cls
echo.
echo 🚀 Starting Backend + Frontend...
echo.
echo In separate terminals, run:
echo 1. Terminal 1: cd backend ^&^& python app.py
echo 2. Terminal 2: cd frontend ^&^& npm run dev
echo.
echo Opening first terminal for backend...
echo.
start cmd /k "cd backend && python app.py"
timeout /t 2
echo Opening second terminal for frontend...
start cmd /k "cd frontend && npm run dev"
echo.
echo ✅ Both services starting in separate terminals
echo Once both are ready, visit: http://localhost:8080
echo.
pause
goto menu

:install_deps
cls
echo.
echo 📦 Installing Dependencies...
echo.
echo Backend dependencies:
cd backend
pip install -r requirements.txt
echo ✅ Backend dependencies installed
echo.
echo Frontend dependencies:
cd ../frontend
call npm install
echo ✅ Frontend dependencies installed
echo.
pause
goto menu

:check_status
cls
echo.
echo 📊 System Status Check
echo ============================================================
echo.

REM Check Python
python --version >nul 2>&1
if %errorlevel%==0 (
    echo ✅ Python: Found
    python --version
) else (
    echo ❌ Python: Not found
)

REM Check Node.js
node --version >nul 2>&1
if %errorlevel%==0 (
    echo ✅ Node.js: Found
    node --version
) else (
    echo ❌ Node.js: Not found
)

REM Check npm
npm --version >nul 2>&1
if %errorlevel%==0 (
    echo ✅ npm: Found
    npm --version
) else (
    echo ❌ npm: Not found
)

REM Check venv
if exist "backend\venv\" (
    echo ✅ Python venv: Exists
) else (
    echo ❌ Python venv: Not found
)

REM Check node_modules
if exist "frontend\node_modules\" (
    echo ✅ Node modules: Installed
) else (
    echo ❌ Node modules: Not installed (run option 4)
)

REM Check .env.local
if exist "frontend\.env.local" (
    echo ✅ Frontend .env.local: Exists
) else (
    echo ⚠️  Frontend .env.local: NOT FOUND (needed for Gemini API)
)

echo.
echo Read AI_CHAT_SETUP_GUIDE.md for detailed setup instructions
echo.
pause
goto menu

:end
echo.
echo 👋 Thanks for using FYP Project!
echo.
exit /b 0
