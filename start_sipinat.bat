@echo off
cd /d "%~dp0"
if not exist ".env" if exist ".env.example" copy /Y ".env.example" ".env" >nul
echo Menyiapkan database SI-PINAT di MySQL XAMPP...
call npm.cmd run db:setup
echo Menjalankan server pengembangan di http://localhost:3000 ...
start "" http://localhost:3000
call npm.cmd run dev
