@echo off
setlocal
cd /d "%~dp0"

echo ==============================================================
echo  Starting CyberMind AI SOC Windows Monitoring Agent
echo  Press Ctrl+C to disconnect cleanly and stop monitoring.
echo ==============================================================

python agent.py %*
if errorlevel 1 (
    echo.
    echo [Agent exited with an error. Check the message above.]
    pause
    exit /b %errorlevel%
)
