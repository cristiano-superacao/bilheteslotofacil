# Script de configuração automatizada do LotoFácil Estratégica para Windows
# Executa: .\setup.ps1

$ErrorActionPreference = "Stop"

Write-Host "🚀 Configurando LotoFácil Estratégica..." -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

# Verificar se Node.js está instalado
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js $nodeVersion encontrado" -ForegroundColor Green
    
    # Verificar versão do Node.js
    $versionNumber = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
    if ($versionNumber -lt 18) {
        Write-Host "❌ Node.js versão 18+ necessária. Versão atual: $nodeVersion" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "❌ Node.js não encontrado!" -ForegroundColor Red
    Write-Host "   Instale Node.js 18+ de https://nodejs.org/" -ForegroundColor Yellow
    exit 1
}

# Instalar dependências principais
Write-Host ""
Write-Host "📦 Instalando dependências principais..." -ForegroundColor Blue
npm install --loglevel=error

# Instalar dependências da API
Write-Host ""
Write-Host "🔧 Instalando dependências da API..." -ForegroundColor Blue
Set-Location api
npm install --loglevel=error
Set-Location ..

# Instalar dependências do frontend
Write-Host ""
Write-Host "🎨 Instalando dependências do frontend..." -ForegroundColor Blue
Set-Location frontend
npm install --loglevel=error
Set-Location ..

# Criar arquivo .env se não existir
if (-not (Test-Path "api\.env")) {
    Write-Host ""
    Write-Host "⚙️  Configurando variáveis de ambiente..." -ForegroundColor Blue
    
    $envContent = @"
# Configuração do Banco de Dados Neon
DATABASE_URL=sua_url_do_neon_aqui

# Configuração do Servidor
NODE_ENV=development
PORT=4000

# Configuração CORS
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,http://127.0.0.1:5500

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
"@
    
    $envContent | Out-File -FilePath "api\.env" -Encoding UTF8
    Write-Host "✅ Arquivo .env criado em api\.env" -ForegroundColor Green
    Write-Host "⚠️  IMPORTANTE: Configure sua DATABASE_URL do Neon no arquivo api\.env" -ForegroundColor Yellow
} else {
    Write-Host "✅ Arquivo .env já existe" -ForegroundColor Green
}

# Criar arquivo de configuração do frontend
if (-not (Test-Path "frontend\.env")) {
    $frontendEnvContent = @"
# URL da API
VITE_API_URL=http://localhost:4000
API_URL=http://localhost:4000
"@
    
    $frontendEnvContent | Out-File -FilePath "frontend\.env" -Encoding UTF8
    Write-Host "✅ Arquivo de configuração do frontend criado" -ForegroundColor Green
}

Write-Host ""
Write-Host "🏥 Verificando saúde do sistema..." -ForegroundColor Blue

# Verificar se as portas estão disponíveis
try {
    $port4000 = Get-NetTCPConnection -LocalPort 4000 -ErrorAction SilentlyContinue
    if ($port4000) {
        Write-Host "⚠️  Porta 4000 em uso - pare o processo antes de iniciar a API" -ForegroundColor Yellow
    }
} catch {
    # Porta está livre
}

try {
    $port3000 = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue
    if ($port3000) {
        Write-Host "⚠️  Porta 3000 em uso - pare o processo antes de iniciar o frontend" -ForegroundColor Yellow
    }
} catch {
    # Porta está livre
}

Write-Host ""
Write-Host "✅ Configuração concluída!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Próximos passos:" -ForegroundColor Cyan
Write-Host "   1. Configure sua DATABASE_URL do Neon em api\.env" -ForegroundColor White
Write-Host "   2. Execute 'npm run dev' para iniciar em modo desenvolvimento" -ForegroundColor White
Write-Host "   3. Execute 'npm run api:start' para iniciar apenas a API" -ForegroundColor White
Write-Host "   4. Execute 'npm run frontend:dev' para iniciar apenas o frontend" -ForegroundColor White
Write-Host ""
Write-Host "🌐 URLs de acesso:" -ForegroundColor Cyan
Write-Host "   Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "   API: http://localhost:4000" -ForegroundColor White
Write-Host "   Health Check: http://localhost:4000/health" -ForegroundColor White
Write-Host "   API Info: http://localhost:4000/api" -ForegroundColor White
Write-Host ""
Write-Host "🔍 Comandos úteis:" -ForegroundColor Cyan
Write-Host "   npm run dev          - Iniciar API + Frontend" -ForegroundColor White
Write-Host "   npm run test         - Executar testes" -ForegroundColor White
Write-Host "   npm run lint         - Verificar código" -ForegroundColor White
Write-Host "   npm run clean        - Limpar node_modules" -ForegroundColor White
Write-Host ""
Write-Host "Happy coding! 🎲✨" -ForegroundColor Magenta