@echo off
setlocal
pushd "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File ".\packaging\windows\open-mage-preview.ps1"
set "tribo_result=%ERRORLEVEL%"
popd
if not "%tribo_result%"=="0" (
  echo.
  echo A previa nao abriu. Confira a mensagem acima.
  pause
)
exit /b %tribo_result%
