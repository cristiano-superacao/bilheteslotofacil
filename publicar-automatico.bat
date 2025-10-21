@echo off
echo.
echo ==========================================
echo    PUBLICACAO AUTOMATICA NO GITHUB
echo ==========================================
echo.

echo Abrindo GitHub no navegador...
start https://github.com/cristiano-superacao/bilheteslotofacil

echo.
echo Aguarde 3 segundos...
timeout /t 3 /nobreak >nul

echo Abrindo pagina de upload...
start https://github.com/cristiano-superacao/bilheteslotofacil/upload/main

echo.
echo ==========================================
echo           INSTRUCOES DE UPLOAD
echo ==========================================
echo.
echo 1. Na pagina que abriu, clique em "choose your files"
echo 2. Selecione TODOS os arquivos desta pasta:
echo    - Pasta frontend (completa)
echo    - netlify.toml
echo    - README.md
echo    - .gitignore
echo.
echo 3. Escreva a mensagem de commit:
echo    "feat: Sistema completo LotoFacil com 10 estrategias"
echo.
echo 4. Clique em "Commit changes"
echo.
echo ==========================================
echo        DEPLOY AUTOMATICO NETLIFY
echo ==========================================
echo.

echo Aguarde 5 segundos...
timeout /t 5 /nobreak >nul

echo Abrindo Netlify...
start https://app.netlify.com/

echo.
echo INSTRUCOES NETLIFY:
echo 1. Faca login com GitHub
echo 2. Clique "New site from Git"
echo 3. Selecione "GitHub"
echo 4. Escolha: cristiano-superacao/bilheteslotofacil
echo 5. Publish directory: frontend
echo 6. Clique "Deploy site"
echo 7. Site settings - Change site name: bilheteslotofacil
echo.
echo URL FINAL: https://bilheteslotofacil.netlify.app
echo.
echo ==========================================
echo               CONCLUIDO!
echo ==========================================
pause
