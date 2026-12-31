@echo off
setlocal
cd /d "%~dp0..\local-worker"
if not exist .env (
 echo Falta local-worker\.env. Ejecuta scripts\setup-local-video-worker.ps1
 pause
 exit /b 1
)
for /f "usebackq tokens=1,* delims==" %%A in (".env") do if not "%%A"=="" set "%%A=%%B"
node server.js
pause
