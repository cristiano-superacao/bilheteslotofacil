# LotoFácil Estratégica - Guia de Deploy

## 🚀 Deploy Local (Desenvolvimento)

### 1. Pré-requisitos
- Node.js 18+ instalado
- PostgreSQL ou conta no Neon
- Git

### 2. Configuração
```bash
# Clone o repositório
git clone <seu-repo>
cd Loto_Facil

# Instale dependências
npm install

# Configure variáveis de ambiente
cp .env.example .env
# Edite .env com suas configurações

# Inicie o servidor
npm run dev
```

O servidor estará disponível em http://localhost:3000

## ☁️ Deploy no Netlify

### 1. Preparação
- Conta no [Netlify](https://netlify.com)
- Conta no [Neon](https://neon.tech) para PostgreSQL
- Repositório no GitHub/GitLab

### 2. Configuração do Banco Neon
1. Crie um projeto no Neon
2. Copie a connection string
3. Adicione nas variáveis de ambiente do Netlify

### 3. Deploy no Netlify
1. Conecte seu repositório no Netlify
2. Configure as variáveis de ambiente:
   - `DATABASE_URL`: Sua connection string do Neon
   - `NODE_ENV`: `production`
   - `ALLOWED_ORIGINS`: Seu domínio do Netlify

3. Settings de build:
   - Build command: `npm run build`
   - Publish directory: `.`
   - Functions directory: `netlify/functions`

### 4. Configuração Automática
O netlify.toml já está configurado com:
- Redirects para Netlify Functions
- Headers de segurança
- SPA routing

## 🔧 Variáveis de Ambiente

### Obrigatórias
- `DATABASE_URL`: Connection string do PostgreSQL/Neon

### Opcionais
- `NODE_ENV`: Ambiente (development/production)
- `PORT`: Porta local (padrão: 3000)
- `ALLOWED_ORIGINS`: Origens permitidas para CORS

## 📊 Monitoramento

### Netlify
- Functions logs no dashboard
- Analytics de tráfego
- Deploy previews automáticos

### Neon
- Monitoring de queries
- Backup automático
- Métricas de performance

## 🔒 Segurança

### Headers configurados:
- Content Security Policy
- CORS otimizado
- Rate limiting
- XSS Protection

### Best practices:
- Environment variables seguras
- Validação de entrada
- Sanitização de dados
- HTTPS obrigatório

## 📈 Performance

### Otimizações implementadas:
- Compressão gzip
- Cache de estatísticas
- Queries otimizadas
- Lazy loading

### Métricas esperadas:
- Time to First Byte: < 200ms
- First Contentful Paint: < 1s
- Lighthouse Score: > 90

## 🐛 Troubleshooting

### Problemas comuns:

1. **Erro de conexão com banco**
   - Verifique DATABASE_URL
   - Confirme se Neon está ativo
   - Check whitelist de IPs

2. **Functions não carregam**
   - Verifique netlify.toml
   - Confirme estrutura de pastas
   - Check logs no Netlify

3. **CORS errors**
   - Verifique ALLOWED_ORIGINS
   - Confirme domínio correto
   - Check headers

### Logs úteis:
```bash
# Local
npm run dev

# Netlify Functions
netlify functions:list
netlify functions:invoke <function-name>

# Banco
psql $DATABASE_URL -c "SELECT version();"
```

## 🔄 CI/CD

### GitHub Actions (opcional)
```yaml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm test
      - run: netlify deploy --prod
```

## 📝 Comandos Úteis

```bash
# Desenvolvimento
npm run dev          # Servidor local
npm test            # Rodar testes
npm run build       # Build para produção

# Deploy
npm run deploy      # Deploy no Netlify
netlify dev         # Servidor local simulando Netlify
netlify functions:list  # Listar functions

# Database
npm run db:migrate  # Rodar migrações (se houver)
npm run db:seed     # Popular dados iniciais
```