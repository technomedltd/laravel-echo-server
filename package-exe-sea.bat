@echo off
REM Laravel Echo Server - Package as Standalone Windows Executable (Node SEA)
REM Uses Node's built-in --build-sea. The exe embeds the Node version this script runs on.
REM Requires Node 26+. esbuild bundles all files into one first.

echo ========================================
echo Laravel Echo Server - Packaging (Node SEA)
echo ========================================
echo.

REM --- Verify Node 26+ ---
for /f "tokens=1 delims=." %%v in ('node -p "process.versions.node"') do set NODEMAJOR=%%v
if %NODEMAJOR% LSS 26 (
    echo ERROR: This needs Node 26+. Current:
    node -v
    echo Run 'nvm use 26' first.
    pause
    exit /b 1
)

REM --- Deps ---
if not exist "node_modules" (
    echo ERROR: node_modules not found. Run 'npm install' first.
    pause
    exit /b 1
)

REM --- Build TypeScript -> dist ---
echo Building TypeScript...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo Build failed.
    pause
    exit /b 1
)
echo.

REM --- Bundle everything into one CJS file ---
REM sqlite3 / native optional deps marked external (loaded lazily in try/catch at runtime).
REM Some packages are ES modules that read import.meta.url, which a CJS bundle does not have.
echo Bundling with esbuild...
call npx esbuild bin/server.js --bundle --platform=node --target=node26 --outfile=sea-bundle.js --external:sqlite3 --external:bufferutil --external:utf-8-validate --define:import.meta.url=__bundleUrl "--banner:js=const __bundleUrl = require('url').pathToFileURL(__filename).href;"
if %ERRORLEVEL% NEQ 0 (
    echo Bundle failed.
    pause
    exit /b 1
)
echo.

REM --- Build the exe ---
if not exist "release" mkdir release
echo Building the exe...
call node --build-sea sea-config.json
if %ERRORLEVEL% NEQ 0 (
    echo Packaging failed. If the exe is in use, stop its service or rename the old exe first.
    pause
    exit /b 1
)

REM --- Cleanup intermediates ---
del sea-bundle.js 2>nul

echo.
echo ========================================
echo SUCCESS!
echo.
echo Standalone executable: release\laravel-echo-server.exe
echo Embedded Node runtime:
node -v
echo No Node.js required on target machine.
echo Keep laravel-echo-server.json (and any SSL files) next to the exe.
echo ========================================
echo.
pause
