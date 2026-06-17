@echo off
REM Laravel Echo Server - Package as Standalone Windows Executable (Official Node SEA)
REM Uses Node 22 built-in Single Executable Applications feature.
REM Requires Node 20+ (use 22). esbuild bundles all files into one; postject injects the blob.

echo ========================================
echo Laravel Echo Server - Packaging (Node SEA)
echo ========================================
echo.

REM --- Verify Node 20+ ---
for /f "tokens=1 delims=." %%v in ('node -p "process.versions.node"') do set NODEMAJOR=%%v
if %NODEMAJOR% LSS 20 (
    echo ERROR: Node SEA needs Node 20+. Current:
    node -v
    echo Run 'nvm use 22' first.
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
echo Bundling with esbuild...
call npx esbuild bin/server.js --bundle --platform=node --target=node22 --outfile=sea-bundle.js --external:sqlite3 --external:bufferutil --external:utf-8-validate
if %ERRORLEVEL% NEQ 0 (
    echo Bundle failed.
    pause
    exit /b 1
)
echo.

REM --- Generate SEA blob ---
echo Generating SEA blob...
call node --experimental-sea-config sea-config.json
if %ERRORLEVEL% NEQ 0 (
    echo Blob generation failed.
    pause
    exit /b 1
)
echo.

REM --- Copy node.exe as base, inject blob ---
if not exist "release" mkdir release
echo Copying node runtime...
call node -e "require('fs').copyFileSync(process.execPath, 'release/laravel-echo-server.exe')"

echo Injecting blob (postject)...
call npx postject release/laravel-echo-server.exe NODE_SEA_BLOB sea-blob.blob --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2
if %ERRORLEVEL% NEQ 0 (
    echo Injection failed.
    pause
    exit /b 1
)

REM --- Cleanup intermediates ---
del sea-bundle.js sea-blob.blob 2>nul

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
