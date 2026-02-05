@echo off
REM Laravel Echo Server - TypeScript Build Script
REM This script compiles TypeScript source files to JavaScript

echo ========================================
echo Laravel Echo Server - Building...
echo ========================================
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo WARNING: node_modules folder not found!
    echo You may need to run 'npm install' first.
    echo.
    pause
    exit /b 1
)

REM Check if TypeScript is installed
where tsc >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Checking for TypeScript in node_modules...
    if not exist "node_modules\.bin\tsc.cmd" (
        echo ERROR: TypeScript compiler not found!
        echo Please run 'npm install' to install dependencies.
        echo.
        pause
        exit /b 1
    )
)

echo Running TypeScript compiler...
echo.

REM Run the build command from package.json
call npm run build

REM Check if build was successful
if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo Build completed successfully!
    echo Output files are in the 'dist' folder.
    echo ========================================
) else (
    echo.
    echo ========================================
    echo Build failed! Check errors above.
    echo ========================================
    pause
    exit /b 1
)

echo.
pause
