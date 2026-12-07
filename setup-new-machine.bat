@echo off
title Cai Dat — DU AN - HAU CAN QUAN SU
cd /d "%~dp0"
echo ========================================================
echo   CAI DAT TU DONG: DU AN - HAU CAN QUAN SU
echo   (Node.js + Remotion + Kokoro-82M TTS)
echo ========================================================
echo.

echo [1/4] Cai dat thu vien Node.js & Remotion...
call npm install
if errorlevel 1 (
  echo [LOI] Khong cai duoc npm packages. Kiem tra Node.js (v18+).
  pause
  exit /b 1
)

echo.
echo [2/4] Tao moi truong ao Python cho Kokoro-82M TTS...
if not exist "tts\.venv\Scripts\python.exe" (
  python -m venv tts\.venv
  if errorlevel 1 (
    echo [LOI] Khong tao duoc Python venv. Kiem tra Python 3.10 - 3.12.
    pause
    exit /b 1
  )
)

echo.
echo [3/4] Cai dat Kokoro-82M (hexgrad/kokoro)...
tts\.venv\Scripts\pip.exe install -r tts\requirements.txt
if errorlevel 1 (
  echo [LOI] Khong cai duoc Kokoro TTS.
  pause
  exit /b 1
)

echo.
echo [4/4] Dong goi giao dien Frontend...
call npm run build
if errorlevel 1 (
  echo [LOI] Build frontend that bai.
  pause
  exit /b 1
)

echo.
echo ========================================================
echo   CAI DAT HOAN TAT!
echo   Chay file "start-studio.bat" de mo he thong ngay.
echo ========================================================
pause
