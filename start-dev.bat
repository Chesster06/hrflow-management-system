@echo off
setlocal
set "NODE_ENV=development"
start "HRFlow Backend" /D "%~dp0backend" cmd /k "npm run dev"
start "HRFlow Frontend" /D "%~dp0frontend" cmd /k "npm run dev -- --host 0.0.0.0"
