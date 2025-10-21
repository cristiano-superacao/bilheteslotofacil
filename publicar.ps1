Write-Host "COMANDOS PARA PUBLICAR NO GITHUB" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Execute estes comandos:" -ForegroundColor Yellow
Write-Host ""
Write-Host "git init" -ForegroundColor White
Write-Host "git remote add origin https://github.com/cristiano-superacao/bilheteslotofacil.git" -ForegroundColor White
Write-Host "git branch -M main" -ForegroundColor White
Write-Host "git add ." -ForegroundColor White
Write-Host "git commit -m ""Sistema completo LotoFacil""" -ForegroundColor White
Write-Host "git push -u origin main" -ForegroundColor White
Write-Host ""

Write-Host "ALTERNATIVA: UPLOAD MANUAL" -ForegroundColor Magenta
Write-Host "=========================" -ForegroundColor Magenta
Write-Host ""
Write-Host "1. Acesse: https://github.com/cristiano-superacao/bilheteslotofacil" -ForegroundColor White
Write-Host "2. Clique em upload files" -ForegroundColor White
Write-Host "3. Arraste todos os arquivos da pasta" -ForegroundColor White
Write-Host "4. Commit changes" -ForegroundColor White
Write-Host ""

Write-Host "DEPLOY NETLIFY" -ForegroundColor Cyan
Write-Host "==============" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. https://app.netlify.com/" -ForegroundColor White
Write-Host "2. New site from Git" -ForegroundColor White
Write-Host "3. Selecione o repositorio" -ForegroundColor White
Write-Host "4. Publish directory: frontend" -ForegroundColor White
Write-Host "5. Deploy" -ForegroundColor White

Write-Host ""
Write-Host "ARQUIVOS PRONTOS:" -ForegroundColor Green

$files = @("frontend\index.html", "frontend\css\style.css", "frontend\css\api-styles.css", "frontend\css\strategy-modal.css", "frontend\js\script.js", "netlify.toml", "README.md")

foreach ($file in $files) {
  if (Test-Path $file) {
    Write-Host "OK: $file" -ForegroundColor Green
  }
  else {
    Write-Host "ERRO: $file" -ForegroundColor Red
  }
}
