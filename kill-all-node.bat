@echo off
echo ========================================
echo Killing ALL Node.js processes...
echo ========================================

REM Method 1: Kill all node.exe processes
taskkill /F /IM node.exe 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [SUCCESS] All Node.js processes killed
) else (
    echo [INFO] No Node.js processes found
)

REM Wait 3 seconds
echo.
echo Waiting 3 seconds for processes to fully terminate...
timeout /t 3 /nobreak >nul

REM Method 2: Kill processes using port 8080 specifically
echo.
echo Checking for processes on port 8080...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8080 ^| findstr LISTENING') do (
    echo Killing process ID %%a using port 8080...
    taskkill /F /PID %%a 2>nul
)

echo.
echo ========================================
echo Done! Port 8080 should now be free.
echo ========================================
echo.
echo Verifying port 8080 status...
netstat -ano | findstr :8080

if %ERRORLEVEL% NEQ 0 (
    echo [SUCCESS] Port 8080 is now FREE!
) else (
    echo [WARNING] Port 8080 still in use. Try these steps:
    echo 1. Close ALL PowerShell/CMD windows
    echo 2. Open Task Manager (Ctrl+Shift+Esc)
    echo 3. Find "Node.js JavaScript Runtime" processes
    echo 4. Right-click each one and select "End Task"
    echo 5. Run this script again
)

echo.
pause
