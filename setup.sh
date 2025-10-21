#!/bin/bash

# Script de configuração automatizada do LotoFácil Estratégica
# Executa: bash setup.sh

set -e  # Sair em caso de erro

echo "🚀 Configurando LotoFácil Estratégica..."
echo "========================================"

# Verificar se Node.js está instalado
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado!"
    echo "   Instale Node.js 18+ de https://nodejs.org/"
    exit 1
fi

# Verificar versão do Node.js
NODE_VERSION=$(node --version | cut -d 'v' -f 2 | cut -d '.' -f 1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js versão 18+ necessária. Versão atual: $(node --version)"
    exit 1
fi

echo "✅ Node.js $(node --version) encontrado"

# Instalar dependências principais
echo ""
echo "📦 Instalando dependências principais..."
npm install --loglevel=error

# Instalar dependências da API
echo ""
echo "🔧 Instalando dependências da API..."
cd api
npm install --loglevel=error
cd ..

# Instalar dependências do frontend
echo ""
echo "🎨 Instalando dependências do frontend..."
cd frontend
npm install --loglevel=error
cd ..

# Criar arquivo .env se não existir
if [ ! -f "api/.env" ]; then
    echo ""
    echo "⚙️  Configurando variáveis de ambiente..."
    cat > api/.env << EOL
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
EOL
    echo "✅ Arquivo .env criado em api/.env"
    echo "⚠️  IMPORTANTE: Configure sua DATABASE_URL do Neon no arquivo api/.env"
else
    echo "✅ Arquivo .env já existe"
fi

# Criar arquivo de configuração do frontend
if [ ! -f "frontend/.env" ]; then
    cat > frontend/.env << EOL
# URL da API
VITE_API_URL=http://localhost:4000
API_URL=http://localhost:4000
EOL
    echo "✅ Arquivo de configuração do frontend criado"
fi

echo ""
echo "🏥 Verificando saúde do sistema..."

# Verificar se as portas estão disponíveis
if lsof -i :4000 &> /dev/null; then
    echo "⚠️  Porta 4000 em uso - pare o processo antes de iniciar a API"
fi

if lsof -i :3000 &> /dev/null; then
    echo "⚠️  Porta 3000 em uso - pare o processo antes de iniciar o frontend"
fi

echo ""
echo "✅ Configuração concluída!"
echo ""
echo "📋 Próximos passos:"
echo "   1. Configure sua DATABASE_URL do Neon em api/.env"
echo "   2. Execute 'npm run dev' para iniciar em modo desenvolvimento"
echo "   3. Execute 'npm run api:start' para iniciar apenas a API"
echo "   4. Execute 'npm run frontend:dev' para iniciar apenas o frontend"
echo ""
echo "🌐 URLs de acesso:"
echo "   Frontend: http://localhost:3000"
echo "   API: http://localhost:4000"
echo "   Health Check: http://localhost:4000/health"
echo "   API Info: http://localhost:4000/api"
echo ""
echo "🔍 Comandos úteis:"
echo "   npm run dev          - Iniciar API + Frontend"
echo "   npm run test         - Executar testes"
echo "   npm run lint         - Verificar código"
echo "   npm run clean        - Limpar node_modules"
echo ""
echo "Happy coding! 🎲✨"