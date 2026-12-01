@echo off
REM Quick script to stop all frontend Node.js processes

echo.
echo ========================================
echo   Stopping Frontend (Port 8080)
echo ========================================
echo.

echo Killing all Node.js processes...
powershell -Command "Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force" 2>nul

echo.
echo Waiting for processes to terminate...
timeout /t 2 /nobreak >nul

echo.
echo Verifying port 8080 is free...
netstat -ano | findstr :8080 >nul 2>&1
if %errorlevel% equ 0 (
    echo WARNING: Port 8080 still in use!
    netstat -ano | findstr :8080
) else (
    echo SUCCESS: Port 8080 is now FREE!
)

echo.
echo Done! You can now run start-frontend.bat
pause
