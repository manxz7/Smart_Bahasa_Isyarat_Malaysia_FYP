@echo off
echo ============================================================
echo    Installing Backend Dependencies in Virtual Environment
echo ============================================================
echo.

echo [1/2] Activating virtual environment...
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
    echo ❌ Virtual environment not found!
    echo Please create it first: python -m venv venv
    pause
    exit /b 1
)

echo.
echo [2/2] Installing dependencies from requirements.txt...
pip install -r requirements.txt

echo.
echo ============================================================
echo ✅ Dependencies installed successfully!
echo ============================================================
echo.
echo Next step: Run the backend
echo   python app.py
echo.
pause
