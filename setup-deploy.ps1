# Setup do Projeto LotoFácil Estratégica para GitHub e Netlify

Write-Host "🎲 Setup do LotoFácil Estratégica" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

# Verificar se o Git está instalado
if (Get-Command git -ErrorAction SilentlyContinue) {
    Write-Host "✅ Git encontrado" -ForegroundColor Green
    
    # Inicializar repositório se não existir
    if (-not (Test-Path ".git")) {
        Write-Host "📁 Inicializando repositório Git..." -ForegroundColor Yellow
        git init
    }
    
    # Configurar remote para o GitHub
    Write-Host "🔗 Configurando remote do GitHub..." -ForegroundColor Yellow
    $remote = git remote get-url origin 2>$null
    if ($LASTEXITCODE -ne 0) {
        git remote add origin https://github.com/cristiano-superacao/bilheteslotofacil.git
        Write-Host "✅ Remote adicionado: https://github.com/cristiano-superacao/bilheteslotofacil.git" -ForegroundColor Green
    } else {
        Write-Host "✅ Remote já configurado: $remote" -ForegroundColor Green
    }
    
    # Substituir README.md
    if (Test-Path "README-novo.md") {
        Copy-Item "README-novo.md" "README.md" -Force
        Remove-Item "README-novo.md"
        Write-Host "✅ README.md atualizado" -ForegroundColor Green
    }
    
    # Adicionar arquivos
    Write-Host "📦 Adicionando arquivos ao Git..." -ForegroundColor Yellow
    git add .
    
    # Fazer commit
    Write-Host "💾 Fazendo commit..." -ForegroundColor Yellow
    git commit -m "feat: Sistema completo LotoFácil com 10 estratégias, modais informativos e integração API oficial"
    
    # Push para GitHub
    Write-Host "🚀 Enviando para GitHub..." -ForegroundColor Yellow
    git branch -M main
    git push -u origin main
    
    Write-Host ""
    Write-Host "✅ Projeto enviado para GitHub com sucesso!" -ForegroundColor Green
    Write-Host "📱 Link do repositório: https://github.com/cristiano-superacao/bilheteslotofacil" -ForegroundColor Cyan
    
} else {
    Write-Host "❌ Git não encontrado!" -ForegroundColor Red
    Write-Host "📥 Por favor, instale o Git: https://git-scm.com/download/windows" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "🔧 Após instalar o Git, execute novamente este script" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "🌐 DEPLOY NO NETLIFY" -ForegroundColor Magenta
Write-Host "===================" -ForegroundColor Magenta
Write-Host ""
Write-Host "Para fazer deploy no Netlify:" -ForegroundColor White
Write-Host "1. 🌐 Acesse: https://app.netlify.com/" -ForegroundColor Yellow
Write-Host "2. 🔗 Conecte sua conta GitHub" -ForegroundColor Yellow
Write-Host "3. ➕ Clique em 'New site from Git'" -ForegroundColor Yellow
Write-Host "4. 📁 Selecione o repositório: cristiano-superacao/bilheteslotofacil" -ForegroundColor Yellow
Write-Host "5. ⚙️  Configurações de build:" -ForegroundColor Yellow
Write-Host "   - Build command: echo 'Deploy direto'" -ForegroundColor Gray
Write-Host "   - Publish directory: frontend" -ForegroundColor Gray
Write-Host "6. 🚀 Clique em 'Deploy site'" -ForegroundColor Yellow
Write-Host "7. ⚙️  Em Site settings > Change site name > bilheteslotofacil" -ForegroundColor Yellow
Write-Host ""
Write-Host "🎯 Seu site estará disponível em: https://bilheteslotofacil.netlify.app" -ForegroundColor Green
Write-Host ""
Write-Host "✨ O arquivo netlify.toml já está configurado para deploy automático!" -ForegroundColor Cyan

# Verificar se existe Netlify CLI
if (Get-Command netlify -ErrorAction SilentlyContinue) {
    Write-Host ""
    Write-Host "🚀 DEPLOY AUTOMÁTICO DISPONÍVEL" -ForegroundColor Green
    Write-Host "Para deploy via CLI:" -ForegroundColor White
    Write-Host "netlify deploy --prod --dir=frontend" -ForegroundColor Gray
}

Write-Host ""
Write-Host "🎉 Setup concluído!" -ForegroundColor Green