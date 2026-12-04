@echo off
setlocal enabledelayedexpansion
cd /d "C:\Users\Gabriel\GitHub\site_escritorio"

node "scripts\sync-gmn-blog.js"
if errorlevel 1 (
    echo [ERRO] Falha na execucao do script sync-gmn-blog.js. Commit cancelado.
    exit /b 1
)

git add -A

git diff --cached --quiet
if errorlevel 1 (
    for /f "tokens=1-3 delims=/" %%a in ("%date%") do set "DATA_BR=%%a-%%b-%%c"
    set "HORA_BR=%time:~0,8%"
    set "HORA_BR=!HORA_BR: =0!"
    git commit -m "chore(blog): atualizacao automatica do blog (!DATA_BR! !HORA_BR!)"
    if errorlevel 1 (
        echo [ERRO] Falha ao realizar o commit no Git.
        exit /b 1
    )
    git push
    if errorlevel 1 (
        echo [ERRO] Commit realizado localmente, mas falhou o git push.
        exit /b 1
    )
    echo [OK] Commit e push enviados ao GitHub com sucesso.
) else (
    echo [INFO] Nenhuma alteracao pendente para commit no GitHub.
)

endlocal