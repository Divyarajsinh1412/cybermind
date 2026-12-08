@echo off
setlocal
cd /d "%~dp0"

echo ==============================================================
echo  CyberMind AI SOC - Windows Endpoint Agent Installer
echo ==============================================================

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python 3.10+ is required. Download from https://www.python.org/downloads/
    pause
    exit /b 1
)

echo [1/2] Installing Python dependencies from requirements.txt...
python -m pip install --upgrade pip >nul 2>&1
python -m pip install -r requirements.txt
if errorlevel 1 (
    echo [ERROR] Dependency installation failed.
    pause
    exit /b 1
)

echo [2/2] Setup complete.
if not "%~1"=="" (
    echo Running registration with supplied arguments...
    python agent.py %*
    exit /b %errorlevel%
)

echo.
echo To register this Windows PC, copy the command from "Add Demo PC" in CyberMind:
echo   python agent.py --device-id DEMO-PC-01 --token "YOUR_TOKEN" --server "http://MAIN_LAPTOP_IP:5000"
echo Or edit config.json and run start-agent.bat.
pause
