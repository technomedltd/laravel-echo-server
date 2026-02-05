@echo off
REM Laravel Echo Server - TypeScript Watch Mode Build Script
REM This script watches for changes and automatically rebuilds

echo ========================================
echo Laravel Echo Server - Watch Mode
echo ========================================
echo.
echo TypeScript will watch for file changes and rebuild automatically.
echo Press Ctrl+C to stop watching.
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo WARNING: node_modules folder not found!
    echo You may need to run 'npm install' first.
    echo.
    pause
    exit /b 1
)

REM Run the dev/watch command from package.json
call npm run dev
