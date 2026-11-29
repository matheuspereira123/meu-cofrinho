@echo off
set "PATH=%~dp0.tools\nodejs;%PATH%"
echo ========================================================
echo        Iniciando Meu Cofrinho - Servidor Local
echo ========================================================
echo.
echo No computador, acesse:
echo    http://localhost:5173
echo.
echo No celular (conectado no mesmo Wi-Fi), acesse:
echo    http://192.168.1.173:5173
echo.
echo Pressione Ctrl+C para encerrar o servidor.
echo ========================================================
echo.
npm run dev -- --host
