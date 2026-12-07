@echo off
title Defense AI Factory — Tong AI Agent A-Z (localhost:8765)
cd /d "%~dp0"
echo ========================================================
echo   DEFENSE AI FACTORY — TONG AI AGENT TU DONG (A-Z)
echo   http://localhost:8765/pipeline
echo ========================================================
start "" http://localhost:8765/pipeline
node server/index.js
pause
