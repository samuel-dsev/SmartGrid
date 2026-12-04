@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
    py -3 -m venv .venv
    if errorlevel 1 goto :falha
)
".venv\Scripts\python.exe" -c "from opendssdirect import dss" >nul 2>&1
if errorlevel 1 (
    ".venv\Scripts\python.exe" -m pip install -r requirements.txt
    if errorlevel 1 goto :falha
)
".venv\Scripts\python.exe" simular.py %*
if errorlevel 1 goto :falha
exit /b 0
:falha
echo Verifique as mensagens acima e as instrucoes do README.
pause
exit /b 1
