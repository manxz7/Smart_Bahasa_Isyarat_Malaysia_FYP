@echo off
REM ====================================================================
REM   BIM Sign Language Translator - System Test & Diagnostics
REM ====================================================================

echo.
echo ====================================================================
echo   SYSTEM DIAGNOSTICS - BIM Sign Language Translator
echo ====================================================================
echo.

REM Test 1: Check Python Installation
echo [TEST 1/8] Checking Python installation...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ FAIL: Python not found
    echo    Install Python from https://www.python.org/
) else (
    python --version
    echo ✅ PASS: Python installed
)
echo.

REM Test 2: Check Node.js Installation
echo [TEST 2/8] Checking Node.js installation...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ FAIL: Node.js not found
    echo    Install Node.js from https://nodejs.org/
) else (
    node --version
    echo ✅ PASS: Node.js installed
)
echo.

REM Test 3: Check Backend Dependencies
echo [TEST 3/8] Checking Python dependencies...
cd backend
pip show flask >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ FAIL: Flask not installed
    echo    Run: pip install -r requirements.txt
) else (
    echo ✅ PASS: Flask installed
)

pip show opencv-python >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ FAIL: OpenCV not installed
    echo    Run: pip install -r requirements.txt
) else (
    echo ✅ PASS: OpenCV installed
)

pip show mediapipe >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ FAIL: MediaPipe not installed
    echo    Run: pip install -r requirements.txt
) else (
    echo ✅ PASS: MediaPipe installed
)

pip show tensorflow >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ FAIL: TensorFlow not installed
    echo    Run: pip install -r requirements.txt
) else (
    echo ✅ PASS: TensorFlow installed
)
cd ..
echo.

REM Test 4: Check Frontend Dependencies
echo [TEST 4/8] Checking Node dependencies...
cd frontend
if not exist "node_modules\" (
    echo ❌ FAIL: node_modules not found
    echo    Run: npm install
) else (
    echo ✅ PASS: node_modules exists
)
cd ..
echo.

REM Test 5: Check Configuration Files
echo [TEST 5/8] Checking configuration files...
if not exist "backend\.env" (
    echo ❌ FAIL: backend\.env not found
    echo    Create from backend\.env.example
) else (
    echo ✅ PASS: backend\.env exists
)

if not exist "frontend\.env" (
    echo ❌ FAIL: frontend\.env not found
    echo    Create with Supabase credentials
) else (
    echo ✅ PASS: frontend\.env exists
    findstr /C:"VITE_SUPABASE_URL" frontend\.env >nul
    if %errorlevel% neq 0 (
        echo ⚠️  WARNING: VITE_SUPABASE_URL not found in .env
    ) else (
        echo    - Supabase URL configured
    )
    findstr /C:"VITE_GEMINI_API_KEY" frontend\.env >nul
    if %errorlevel% neq 0 (
        echo ⚠️  WARNING: VITE_GEMINI_API_KEY not found in .env
    ) else (
        echo    - Gemini API configured
    )
)
echo.

REM Test 6: Check ML Models
echo [TEST 6/8] Checking ML models...
if not exist "backend\model\keypoint_classifier\keypoint_classifier.tflite" (
    echo ❌ FAIL: Keypoint classifier model not found
) else (
    echo ✅ PASS: Keypoint classifier exists
)

if not exist "backend\model\keypoint_classifier\keypoint_classifier_label.csv" (
    echo ❌ FAIL: Keypoint classifier labels not found
) else (
    echo ✅ PASS: Keypoint classifier labels exist
)
echo.

REM Test 7: Check Ports
echo [TEST 7/8] Checking if ports are available...
netstat -ano | findstr ":5000" >nul
if %errorlevel% equ 0 (
    echo ⚠️  WARNING: Port 5000 (backend) is in use
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5000" ^| findstr "LISTENING"') do (
        set PID=%%a
        for /f "tokens=1" %%b in ('tasklist /FI "PID eq %%a" /NH') do (
            echo    Process: %%b (PID: %%a^)
        )
    )
) else (
    echo ✅ PASS: Port 5000 available
)

netstat -ano | findstr ":8080" >nul
if %errorlevel% equ 0 (
    echo ⚠️  WARNING: Port 8080 (frontend) is in use
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8080" ^| findstr "LISTENING"') do (
        set PID=%%a
        for /f "tokens=1" %%b in ('tasklist /FI "PID eq %%a" /NH') do (
            echo    Process: %%b (PID: %%a^)
        )
    )
) else (
    echo ✅ PASS: Port 8080 available
)
echo.

REM Test 8: Check Camera Access
echo [TEST 8/8] Testing camera access...
echo    (This may take a few seconds...)
cd backend
python -c "import cv2; cap = cv2.VideoCapture(0); ret, _ = cap.read(); cap.release(); print('✅ PASS: Camera accessible' if ret else '❌ FAIL: Cannot access camera')" 2>nul
if %errorlevel% neq 0 (
    echo ❌ FAIL: Camera test error
)
cd ..
echo.

echo ====================================================================
echo   DIAGNOSTICS COMPLETE
echo ====================================================================
echo.
echo If all tests passed, you can start the system with: start.bat
echo.
echo Common fixes:
echo   - Port in use: Run kill-all-node.bat
echo   - Missing dependencies: Run install-deps.bat
echo   - Camera issues: Check camera permissions in Windows Settings
echo.
pause
