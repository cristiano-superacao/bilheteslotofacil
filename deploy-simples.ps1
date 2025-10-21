# Deploy automático - Abre páginas e mostra instruções

Write-Host "🚀 ATUALIZANDO GITHUB E DEPLOY NETLIFY" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

# Verificar arquivos
Write-Host "📦 Verificando arquivos..." -ForegroundColor Yellow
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

$allGood = $true
foreach ($file in $files) {
  if (Test-Path $file) {
    Write-Host "✅ $file" -ForegroundColor Green
  }
  else {
    Write-Host "❌ $file" -ForegroundColor Red
    $allGood = $false
  }
}

if (-not $allGood) {
  Write-Host ""
  Write-Host "❌ Alguns arquivos estão faltando!" -ForegroundColor Red
  exit 1
}

Write-Host ""
Write-Host "🌐 Abrindo GitHub para upload..." -ForegroundColor Yellow
Start-Process "https://github.com/cristiano-superacao/bilheteslotofacil"
Start-Sleep 2

Write-Host "📤 Abrindo página de upload..." -ForegroundColor Yellow
Start-Process "https://github.com/cristiano-superacao/bilheteslotofacil/upload/main"
Start-Sleep 3

Write-Host ""
Write-Host "📋 PASSO 1 - UPLOAD GITHUB:" -ForegroundColor Green
Write-Host "============================" -ForegroundColor Green
Write-Host "1. Na página que abriu, clique 'choose your files'" -ForegroundColor White
Write-Host "2. Selecione TODOS os 8 arquivos listados acima" -ForegroundColor White
Write-Host "3. Commit message: 'update: Sistema LotoFacil atualizado'" -ForegroundColor White
Write-Host "4. Clique 'Commit changes'" -ForegroundColor White
Write-Host ""

Write-Host "🌐 Abrindo Netlify..." -ForegroundColor Yellow
Start-Process "https://app.netlify.com/"
Start-Sleep 2

Write-Host ""
Write-Host "📋 PASSO 2 - DEPLOY NETLIFY:" -ForegroundColor Cyan
Write-Host "=============================" -ForegroundColor Cyan
Write-Host "1. Faça login no Netlify (se não estiver logado)" -ForegroundColor White
Write-Host "2. Clique 'New site from Git'" -ForegroundColor White
Write-Host "3. Selecione 'GitHub'" -ForegroundColor White
Write-Host "4. Escolha: cristiano-superacao/bilheteslotofacil" -ForegroundColor White
Write-Host "5. Build settings:" -ForegroundColor White
Write-Host "   - Build command: (deixe vazio)" -ForegroundColor Gray
Write-Host "   - Publish directory: frontend" -ForegroundColor Gray
Write-Host "6. Clique 'Deploy site'" -ForegroundColor White
Write-Host "7. Após deploy, vá em Site settings" -ForegroundColor White
Write-Host "8. Change site name → bilheteslotofacil" -ForegroundColor White
Write-Host ""

Write-Host "🎯 URL FINAL: https://bilheteslotofacil.netlify.app" -ForegroundColor Green
Write-Host ""
Write-Host "✨ FUNCIONALIDADES DO SITE:" -ForegroundColor Magenta
Write-Host "- 10 estratégias de apostas" -ForegroundColor White
Write-Host "- Botões 'Gerar bilhete' funcionando" -ForegroundColor White
Write-Host "- Botões 'Saiba mais' com modais informativos" -ForegroundColor White
Write-Host "- API oficial da Caixa integrada" -ForegroundColor White
Write-Host "- Design responsivo e cores oficiais" -ForegroundColor White
Write-Host ""
Write-Host "🎉 PROCESSO INICIADO - SIGA AS INSTRUÇÕES ACIMA!" -ForegroundColor Green
