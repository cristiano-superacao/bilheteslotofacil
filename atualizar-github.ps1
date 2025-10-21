# Script para atualizar GitHub usando Git
$ErrorActionPreference = "Stop"

Write-Host "🚀 ATUALIZANDO GITHUB COM GIT" -ForegroundColor Cyan
Write-Host "=============================" -ForegroundColor Cyan
Write-Host ""

# Definir caminho do Git
$gitPath = "C:\Program Files\Git\bin\git.exe"

# Verificar se arquivos existem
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
    } else {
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
Write-Host "🔧 Configurando Git..." -ForegroundColor Yellow

# Verificar se já é um repositório Git
if (-not (Test-Path ".git")) {
    Write-Host "📁 Inicializando repositório Git..." -ForegroundColor Yellow
    & $gitPath init
    
    Write-Host "🔗 Adicionando remote origin..." -ForegroundColor Yellow
    & $gitPath remote add origin https://github.com/cristiano-superacao/bilheteslotofacil.git
} else {
    Write-Host "📁 Repositório Git já existe" -ForegroundColor Green
}

# Configurar branch principal
Write-Host "🌿 Configurando branch main..." -ForegroundColor Yellow
& $gitPath branch -M main

# Adicionar arquivos
Write-Host "📦 Adicionando arquivos..." -ForegroundColor Yellow
& $gitPath add .

# Verificar status
Write-Host "📊 Status do repositório:" -ForegroundColor Cyan
& $gitPath status --short

# Fazer commit
Write-Host ""
Write-Host "💾 Fazendo commit..." -ForegroundColor Yellow
$commitMessage = "update: Sistema LotoFácil completo com 10 estratégias, modais informativos e API oficial"
& $gitPath commit -m $commitMessage

# Push para GitHub
Write-Host ""
Write-Host "🚀 Enviando para GitHub..." -ForegroundColor Yellow
Write-Host "⚠️  Você pode precisar fazer login no GitHub" -ForegroundColor Red

try {
    & $gitPath push -u origin main
    Write-Host ""
    Write-Host "✅ SUCESSO! GitHub atualizado!" -ForegroundColor Green
    Write-Host "🔗 https://github.com/cristiano-superacao/bilheteslotofacil" -ForegroundColor Cyan
    
    Write-Host ""
    Write-Host "🌐 PRÓXIMO PASSO - DEPLOY NETLIFY:" -ForegroundColor Magenta
    Write-Host "1. Acesse: https://app.netlify.com/" -ForegroundColor White
    Write-Host "2. New site from Git → GitHub" -ForegroundColor White
    Write-Host "3. Selecione: cristiano-superacao/bilheteslotofacil" -ForegroundColor White
    Write-Host "4. Publish directory: frontend" -ForegroundColor White
    Write-Host "5. Deploy site" -ForegroundColor White
    Write-Host "6. Change site name → bilheteslotofacil" -ForegroundColor White
    Write-Host ""
    Write-Host "🎯 URL final: https://bilheteslotofacil.netlify.app" -ForegroundColor Cyan
    
    # Abrir Netlify
    Write-Host ""
    Write-Host "🌐 Abrindo Netlify..." -ForegroundColor Yellow
    Start-Process "https://app.netlify.com/"
    
} catch {
    Write-Host ""
    Write-Host "❌ Erro no push. Você precisa fazer login no GitHub." -ForegroundColor Red
    Write-Host "💡 Soluções:" -ForegroundColor Yellow
    Write-Host "1. Execute: git config --global user.name 'Seu Nome'" -ForegroundColor White
    Write-Host "2. Execute: git config --global user.email 'seu@email.com'" -ForegroundColor White
    Write-Host "3. Tente novamente o push" -ForegroundColor White
    Write-Host ""
    Write-Host "🔐 Ou use token do GitHub:" -ForegroundColor Yellow
    Write-Host "1. https://github.com/settings/tokens" -ForegroundColor White
    Write-Host "2. Generate new token" -ForegroundColor White
    Write-Host "3. Use o token como senha quando solicitar" -ForegroundColor White
}

Write-Host ""
Write-Host "🎉 PROCESSO CONCLUÍDO!" -ForegroundColor Green