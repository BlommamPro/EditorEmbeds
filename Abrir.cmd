@echo off
cd /d "%~dp0"
node publicador.cjs
if errorlevel 1 pause
