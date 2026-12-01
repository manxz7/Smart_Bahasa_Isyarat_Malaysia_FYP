@echo off
echo ============================================================
echo    Testing Backend Connection
echo ============================================================
echo.

echo [1/3] Checking if port 5000 is in use...
netstat -ano | findstr :5000
if %ERRORLEVEL% EQU 0 (
    echo ✓ Port 5000 is listening
) else (
    echo ❌ Port 5000 is NOT listening - Backend is not running!
    echo.
    echo Please start backend first:
    echo   cd backend
    echo   python app.py
    pause
    exit /b 1
)

echo.
echo [2/3] Testing /status endpoint...
curl -s http://127.0.0.1:5000/status
if %ERRORLEVEL% EQU 0 (
    echo.
    echo ✓ Backend is responding
) else (
    echo ❌ Backend is not responding
)

echo.
echo [3/3] Testing /run_camera endpoint...
curl -s -X POST http://127.0.0.1:5000/run_camera
if %ERRORLEVEL% EQU 0 (
    echo.
    echo ✓ Camera endpoint works
) else (
    echo ❌ Camera endpoint failed
)

echo.
echo ============================================================
echo Test complete!
echo ============================================================
pause
