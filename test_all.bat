@echo off
echo =========================================================================
echo   CYBERMIND TEST SUITE - AUTOMATED VALIDATION
echo =========================================================================
echo.

echo Running Phase 2 Authentication & RBAC Test Suite...
cd backend
node tests/auth.test.js
if %errorlevel% neq 0 (
    echo [ERROR] Authentication tests failed!
    pause
    exit /b %errorlevel%
)

echo.
echo Running Phase 4-10 End-to-End API Integration Test Suite...
node tests/api.test.js
if %errorlevel% neq 0 (
    echo [ERROR] Integration tests failed!
    pause
    exit /b %errorlevel%
)

echo.
echo Testing Frontend Build...
cd ..\frontend
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Frontend build failed!
    pause
    exit /b %errorlevel%
)

echo.
echo =========================================================================
echo   ALL CYBERMIND TEST SUITES PASSED WITH ZERO ERRORS!
echo =========================================================================
pause

