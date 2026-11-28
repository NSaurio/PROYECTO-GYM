@echo off
cd /d "%~dp0"
echo Panel en http://localhost:3000  (no cierres esta ventana)
call npm start
pause
