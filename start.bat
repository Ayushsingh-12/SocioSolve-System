@echo off
echo ========================================================
echo   Starting SocioSolve System (S3) Fullstack App
echo   Team ID: GI2026030
echo   Authors: Ayush Singh & Hariom Jee Rai
echo ========================================================
echo.

cd /d "%~dp0\backend"
echo [1/2] Checking backend and database connection...
node server.js
pause
