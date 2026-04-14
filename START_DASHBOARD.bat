@echo off
echo ======================================
echo  FABRIQS AI - Auto Launch System
echo ======================================
echo.

echo [1/3] Checking Node.js...
node -v >nul 2>&1
IF %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js not found!
    echo Please install Node.js from https://nodejs.org first.
    pause
    exit /b 1
)
echo Node.js found!

echo.
echo [2/3] Installing Web Dashboard dependencies...
cd web_dashboard
call npm install
echo.

echo [3/3] Starting Web Dashboard...
echo Dashboard will open at http://localhost:3000
start cmd /k "npm run dev"
cd ..

echo.
echo ======================================
echo  Web Dashboard is starting...
echo  Open http://localhost:3000 in browser
echo ======================================
pause
a