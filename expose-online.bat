@echo off
echo ======================================
echo   BIM Translator - Expose Online
echo ======================================
echo.

echo [INFO] This script will expose your project to the internet using ngrok
echo.

echo STEP 1: Make sure your backend is running
echo   - Open another terminal and run: start-backend.bat
echo.
pause

echo STEP 2: Starting frontend...
cd frontend
start "BIM Frontend" cmd /k "npm run dev"
timeout /t 5 /nobreak >nul

echo.
echo STEP 3: To expose online, you need ngrok:
echo   1. Download: https://ngrok.com/download
echo   2. Extract ngrok.exe to this folder
echo   3. Get free token: https://dashboard.ngrok.com/get-started/your-authtoken
echo   4. Run: ngrok config add-authtoken YOUR_TOKEN
echo   5. Run: ngrok http 8080
echo.
echo After running ngrok, you'll get a URL like:
echo   https://abc123.ngrok-free.app
echo.
echo Share this URL to access your project from anywhere!
echo.
pause
