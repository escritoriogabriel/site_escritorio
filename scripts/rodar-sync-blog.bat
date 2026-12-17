@echo off
setlocal
cd /d "%~dp0.."

node "scripts\sync-gmn-blog.js" --from-google
if errorlevel 1 (
    echo [ERRO] Falha ao importar publicacoes. Nenhum build, commit ou push foi executado.
    exit /b 1
)

echo [OK] Importacao concluida em content\blog-drafts.
echo Revise cada rascunho e publique manualmente seguindo o README.
endlocal
