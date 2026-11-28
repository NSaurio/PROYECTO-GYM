@echo off
cd /d "%~dp0"
echo === Configurando el panel de FIT LIFE.GYM ===
where node >nul 2>nul || (echo ERROR: No tienes Node.js. Instalalo desde https://nodejs.org ^(version LTS^) y vuelve a ejecutar este archivo. & pause & exit /b 1)
if not exist .env (
  node -e "const fs=require('fs');const s=require('crypto').randomBytes(48).toString('hex');fs.writeFileSync('.env',fs.readFileSync('.env.example','utf8').replace(/^SESSION_SECRET=.*$/m,'SESSION_SECRET='+s))"
  echo Archivo .env creado.
) else (echo El archivo .env ya existe, no se toca.)
call npm install || (pause & exit /b 1)
echo.
echo === Crea tu usuario administrador ===
call npm run crear-admin
echo.
echo Listo. Para abrir el panel ejecuta iniciar.bat
pause
