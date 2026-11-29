h@echo off
set "PATH=%~dp0.tools\nodejs;%PATH%"
echo ========================================================
echo        Enviando Meu Cofrinho para o GitHub
echo ========================================================
echo.
echo Sera aberta a janela de autenticacao do GitHub no seu navegador.
echo Faca login com a conta: matheuspereira123
echo.
git push -u origin main
echo.
pause
