# Script para gerar comandos Git para publicação manual

Write-Host "🎯 COMANDOS PARA PUBLICAR NO GITHUB" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "📋 Execute estes comandos em sequência:" -ForegroundColor Yellow
Write-Host ""

$commands = @(
  "# 1. Navegar para o diretório do projeto",
  "cd `"C:\Users\Farmacia L7\Desktop\Cristiano\Loto_Facil`"",
  "",
  "# 2. Inicializar repositório Git",
  "git init",
  "",
  "# 3. Configurar remote do GitHub",
  "git remote add origin https://github.com/cristiano-superacao/bilheteslotofacil.git",
  "",
  "# 4. Configurar branch principal",
  "git branch -M main",
  "",
  "# 5. Adicionar todos os arquivos",
  "git add .",
  "",
  "# 6. Fazer commit",
  "git commit -m `"feat: Sistema completo LotoFácil com 10 estratégias, modais informativos e API oficial`"",
  "",
  "# 7. Enviar para GitHub",
  "git push -u origin main"
)

foreach ($cmd in $commands) {
  if ($cmd.StartsWith("#")) {
    Write-Host $cmd -ForegroundColor Green
  }
  elseif ($cmd -eq "") {
    Write-Host ""
  }
  else {
    Write-Host $cmd -ForegroundColor White
  }
}

Write-Host ""
Write-Host "🔧 ALTERNATIVA: UPLOAD MANUAL" -ForegroundColor Magenta
Write-Host "=============================" -ForegroundColor Magenta
Write-Host ""
Write-Host "Se não tiver Git instalado:" -ForegroundColor Yellow
Write-Host "1. 🌐 Acesse: https://github.com/cristiano-superacao/bilheteslotofacil" -ForegroundColor White
Write-Host "2. 📁 Clique em 'uploading an existing file'" -ForegroundColor White
Write-Host "3. 📦 Arraste a pasta 'frontend' e os arquivos:" -ForegroundColor White
Write-Host "   - netlify.toml" -ForegroundColor Gray
Write-Host "   - README.md" -ForegroundColor Gray
Write-Host "   - .gitignore" -ForegroundColor Gray
Write-Host "4. 💾 Commit: 'feat: Sistema completo LotoFácil'" -ForegroundColor White
Write-Host ""

Write-Host "🎯 DEPOIS DO UPLOAD - NETLIFY DEPLOY" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. 🌐 Acesse: https://app.netlify.com/" -ForegroundColor White
Write-Host "2. 🔗 New site from Git → GitHub" -ForegroundColor White
Write-Host "3. 📁 Selecione: cristiano-superacao/bilheteslotofacil" -ForegroundColor White
Write-Host "4. ⚙️  Publish directory: frontend" -ForegroundColor White
Write-Host "5. 🚀 Deploy site" -ForegroundColor White
Write-Host "6. 🏷️  Site settings → Change site name → bilheteslotofacil" -ForegroundColor White
Write-Host ""
Write-Host "✅ URL final: https://bilheteslotofacil.netlify.app" -ForegroundColor Green

Write-Host ""
Write-Host "📊 ARQUIVOS PRONTOS PARA UPLOAD" -ForegroundColor Magenta
Write-Host "===============================" -ForegroundColor Magenta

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
    Write-Host "✅ $file" -ForegroundColor Green
  }
  else {
    Write-Host "❌ $file (não encontrado)" -ForegroundColor Red
  }
}

Write-Host ""
Write-Host "🎉 PROJETO PRONTO PARA PUBLICAÇÃO!" -ForegroundColor Green
