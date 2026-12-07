@echo off
chcp 65001 >nul
setlocal

set "ROOT=%~dp0"

echo ============================================================
echo   AvaliaTech - Inicializacao do Sistema
echo ============================================================
echo.

where mvn.cmd >nul 2>&1
if errorlevel 1 goto :erro_mvn

where npm.cmd >nul 2>&1
if errorlevel 1 goto :erro_npm

if exist "%ROOT%frontend\node_modules" goto :deps_ok
echo [1/3] Dependencias do frontend nao encontradas. Executando npm install...
pushd "%ROOT%frontend"
call npm.cmd install
if errorlevel 1 goto :erro_npm_install
popd
goto :start_services

:deps_ok
echo [1/3] Dependencias do frontend verificadas.

:start_services
echo [2/3] Verificando Backend na porta 8080...
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:8080/api/auth/login' -Method Options -UseBasicParsing -TimeoutSec 2; exit 0 } catch { if ($_.Exception.Response) { exit 0 } else { exit 1 } }" >nul 2>&1
if not errorlevel 1 (
    echo       Backend ja esta em execucao na porta 8080.
) else (
    echo       Iniciando Backend Spring Boot na porta 8080...
    start "AvaliaTech - Backend 8080" /D "%ROOT%backend" cmd /k "mvn.cmd spring-boot:run"
)

echo [3/3] Verificando Frontend na porta 4200...
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:4200' -UseBasicParsing -TimeoutSec 2; exit 0 } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 (
    echo       Frontend ja esta em execucao na porta 4200.
) else (
    echo       Iniciando Frontend Angular na porta 4200...
    start "AvaliaTech - Frontend 4200" /D "%ROOT%frontend" cmd /k "npm.cmd start"
)

echo.
echo Aguardando o sistema ficar pronto em http://localhost:4200 ...
powershell -NoProfile -Command "$limit = (Get-Date).AddSeconds(60); while ((Get-Date) -lt $limit) { try { $r = Invoke-WebRequest -Uri 'http://localhost:4200' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -ge 200) { exit 0 } } catch { Start-Sleep -Milliseconds 1000 } }; exit 1" >nul 2>&1
if errorlevel 1 goto :nao_abriu

echo Abrindo http://localhost:4200 no navegador...
start "" "http://localhost:4200"
goto :fim

:nao_abriu
echo O Frontend ainda esta compilando. Assim que terminar, acesse: http://localhost:4200
goto :fim

:erro_mvn
echo [ERRO] Maven nao encontrado no PATH.
echo Instale o Apache Maven 3.9+ e tente novamente.
pause
exit /b 1

:erro_npm
echo [ERRO] Node.js / npm nao encontrado no PATH.
echo Instale o Node.js 22+ e tente novamente.
pause
exit /b 1

:erro_npm_install
popd
echo [ERRO] Falha ao instalar dependencias do frontend.
pause
exit /b 1

:fim
echo.
echo ============================================================
echo   Sistema iniciado!
echo   - Frontend: http://localhost:4200
echo   - Backend:  http://localhost:8080
echo.
echo   Para encerrar, feche as janelas de Backend e Frontend
echo   ou pressione Ctrl+C em cada uma delas.
echo ============================================================
echo.
pause
endlocal
