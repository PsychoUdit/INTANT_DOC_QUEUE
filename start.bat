@echo off
title QueueDoc - Real-time Doctor Queue
cd /d "%~dp0"

echo ============================================
echo  QueueDoc - Real-time Doctor Queue (Pilot)
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js not found.
    echo Install it from https://nodejs.org then run this again.
    pause
    exit /b 1
)

if not exist node_modules (
    echo [1/3] Installing dependencies, first run...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed. Check your internet connection.
        pause
        exit /b 1
    )
) else (
    echo [1/3] Dependencies already installed.
)

if not exist .env.local (
    echo [2/3] Creating .env.local from template...
    copy .env.example .env.local >nul
    echo.
    echo [IMPORTANT] Paste your Supabase keys into .env.local:
    echo   VITE_SUPABASE_URL=https://your-project.supabase.co
    echo   VITE_SUPABASE_ANON_KEY=your-key
    echo.
    echo Then run this file again.
    pause
    exit /b 1
)

set "URLVAL="
for /f "tokens=1,* delims==" %%a in ('findstr /B "VITE_SUPABASE_URL=" .env.local') do set "URLVAL=%%b"
if "%URLVAL%"=="" (
    echo [WARNING] VITE_SUPABASE_URL is empty in .env.local.
    echo Add your Supabase URL and key, then run this again.
    pause
    exit /b 1
)

echo [3/3] Starting server at http://localhost:5173
echo        Patient view:  http://localhost:5173/clinic/indore-family-clinic
echo        Staff PIN:     1234 (or VITE_STAFF_PIN in .env.local)
echo.
echo The app will open in your browser shortly.
start "" cmd /c "npm run dev"
timeout /t 6 /nobreak >nul
start "" "http://localhost:5173/"
