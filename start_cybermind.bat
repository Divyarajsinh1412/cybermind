@echo off
setlocal
cd /d "%~dp0"

echo =========================================================================
echo   CYBERMIND PLATFORM - ONE-CLICK SYSTEM LAUNCHER
echo   AI-Powered Threat Detection, Monitoring & Prevention Platform
echo =========================================================================
echo.

echo [1/3] Starting Python AI Anomaly Microservice (Port 5001)...
start "CyberMind AI Service" cmd /k "cd /d ""%~dp0ai-service"" && python app.py"

timeout /t 2 >nul

echo [2/3] Starting CyberMind Backend API & WebSocket Engine (Port 5000)...
start "CyberMind Backend Server" cmd /k "cd /d ""%~dp0backend"" && npm start"

timeout /t 2 >nul

echo [3/3] Starting CyberMind Modern React Frontend (Port 3000)...
start "CyberMind Frontend UI" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo.
echo =========================================================================
echo   CYBERMIND IS RUNNING!
echo   Frontend Dashboard:  http://localhost:3000
echo   Backend REST API:    http://localhost:5000/api
echo   AI Anomaly Service:  http://localhost:5001/api/ai
echo =========================================================================
echo.
echo Opening browser in 3 seconds...
timeout /t 3 >nul
start http://localhost:3000
