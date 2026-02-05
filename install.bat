@echo off
REM Laravel Echo Server - Installation Script
REM This script installs npm dependencies while skipping native builds
REM This avoids sqlite3 compilation issues on Windows without Visual Studio Build Tools

echo ========================================
echo Laravel Echo Server - Installing Dependencies...
echo ========================================
echo.
echo Note: This script uses --ignore-scripts to skip native builds.
echo This avoids sqlite3 compilation errors on Windows.
echo The application will work fine without sqlite3 (it's optional).
echo.

REM Check if package.json exists
if not exist "package.json" (
    echo ERROR: package.json not found!
    echo Please run this script from the project root directory.
    echo.
    pause
    exit /b 1
)

echo Running npm install with --ignore-scripts flag...
echo.

REM Run npm install with --ignore-scripts to skip native builds
call npm install --ignore-scripts

REM Check if install was successful
if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo Installation completed successfully!
    echo ========================================
    echo.
    echo Note: sqlite3 was not installed (it's a peer dependency).
    echo This is fine - the application handles missing sqlite3 gracefully.
    echo If you need SQLite support, install Visual Studio Build Tools
    echo and run: npm install sqlite3
    echo.
) else (
    echo.
    echo ========================================
    echo Installation failed! Check errors above.
    echo ========================================
    pause
    exit /b 1
)

echo.
pause
