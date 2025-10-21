# UPLOAD MANUAL PARA GITHUB - MAIS SIMPLES

Write-Host "🚀 UPLOAD MANUAL PARA GITHUB" -ForegroundColor Cyan
Write-Host "============================" -ForegroundColor Cyan
Write-Host ""

# Abrir GitHub diretamente na página de upload
Write-Host "1. Abrindo página de upload do GitHub..." -ForegroundColor Yellow
Start-Process "https://github.com/cristiano-superacao/bilheteslotofacil/upload/main"
Start-Sleep 2

Write-Host ""
Write-Host "📋 INSTRUÇÕES DE UPLOAD:" -ForegroundColor Green
Write-Host ""
Write-Host "1. Na página que abriu:" -ForegroundColor White
Write-Host "   - Clique em 'choose your files'" -ForegroundColor Gray
Write-Host "   - OU arraste os arquivos para a área" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Selecione ESTES arquivos:" -ForegroundColor White

$files = @(
  "frontend\index.html",
  "frontend\css\style.css",
  "frontend\css\api-styles.css",
  "frontend\css\strategy-modal.css",
  "frontend\js\script.js",
  "netlify.toml",
  "README.md",
  ".gitignore"
)

foreach ($file in $files) {
  if (Test-Path $file) {
    Write-Host "   ✅ $file" -ForegroundColor Green
  }
  else {
    Write-Host "   ❌ $file (não encontrado)" -ForegroundColor Red
  }
}

Write-Host ""
Write-Host "3. Mensagem de commit:" -ForegroundColor White
Write-Host '   "feat: Sistema completo LotoFácil com 10 estratégias"' -ForegroundColor Gray
Write-Host ""
Write-Host "4. Clique em 'Commit changes'" -ForegroundColor White
Write-Host ""

Write-Host "🌐 DEPLOY NETLIFY (após upload):" -ForegroundColor Magenta
Write-Host ""
Write-Host "1. Acessar: https://app.netlify.com/" -ForegroundColor White
Write-Host "2. New site from Git → GitHub" -ForegroundColor White
Write-Host "3. Selecionar: cristiano-superacao/bilheteslotofacil" -ForegroundColor White
Write-Host "4. Publish directory: frontend" -ForegroundColor White
Write-Host "5. Deploy site" -ForegroundColor White
Write-Host "6. Change site name: bilheteslotofacil" -ForegroundColor White
Write-Host ""
Write-Host "🎯 URL final: https://bilheteslotofacil.netlify.app" -ForegroundColor Cyan

Write-Host ""
Write-Host "✨ ARQUIVOS PRONTOS PARA UPLOAD!" -ForegroundColor Green
