@echo off
echo Stopping all Node processes...
taskkill /F /IM node.exe >nul 2>&1

echo Waiting 2 seconds...
timeout /t 2 /nobreak >nul

echo Starting frontend on port 8080...
cd frontend
start "Vite Dev Server" cmd /k "npm run dev"

echo Done! Frontend should be at http://localhost:8080
