@echo off
setlocal

cd /d "%~dp0" || exit /b 1
call npm.cmd --prefix frontend run build || exit /b 1
call npm.cmd --prefix backend run build || exit /b 1
set "NODE_ENV=production"
cd backend || exit /b 1
node dist/Server.js
exit /b %errorlevel%
