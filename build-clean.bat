@echo off
REM Laravel Echo Server - Clean and Build Script
REM This script removes old build files and rebuilds from scratch

echo ========================================
echo Laravel Echo Server - Clean Build
echo ========================================
echo.

REM Remove dist folder if it exists
if exist "dist" (
    echo Removing old build files...
    rmdir /s /q dist
    echo Old build files removed.
    echo.
)

REM Run the build
call build.bat
