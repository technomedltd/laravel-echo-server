@echo off
REM Laravel Echo Server - Package as Standalone Windows Executable
REM This script packages the application into a single .exe file using pkg

echo ========================================
echo Laravel Echo Server - Packaging Executable
echo ========================================
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo ERROR: node_modules folder not found!
    echo Please run 'npm install' first.
    echo.
    pause
    exit /b 1
)

REM Build TypeScript first if needed
if not exist "dist" (
    echo Building TypeScript first...
    call npm run build
    if %ERRORLEVEL% NEQ 0 (
        echo Build failed! Cannot package executable.
        pause
        exit /b 1
    )
    echo.
)

REM Install pkg locally if not already installed
if not exist "node_modules\pkg" (
    echo Installing pkg...
    call npm install --save-dev pkg
    echo.
)

REM Create release directory
if not exist "release" mkdir release

echo Packaging application as Windows executable...
echo This may take a few minutes (first time will download Node.js binaries)...
echo.

REM Package the executable
REM - bin/server.js is the entry point
REM - --targets node18-win-x64 targets Node.js 18 for Windows 64-bit (compatible with Node 22)
REM - --output specifies where to save the .exe
call npx pkg bin/server.js --targets node18-win-x64 --output release/laravel-echo-server.exe

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo SUCCESS!
    echo.
    echo Standalone executable created:
    echo   release\laravel-echo-server.exe
    echo.
    echo This .exe file includes Node.js and all dependencies.
    echo No Node.js installation required on target machines!
    echo ========================================
) else (
    echo.
    echo ========================================
    echo Packaging failed!
    echo ========================================
    pause
    exit /b 1
)

echo.
pause
