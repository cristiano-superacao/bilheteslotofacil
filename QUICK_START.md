# 🚀 Guia de Instalação Rápida - LotoFácil Estratégica

## ⚡ Setup em 5 Minutos

### 1. Pré-requisitos
- ✅ Node.js 18+ instalado ([baixar aqui](https://nodejs.org/))
- ✅ Conta gratuita no [Neon](https://neon.tech/) para banco de dados

### 2. Clone e Configure
```bash
# Windows (PowerShell)
git clone https://github.com/seu-usuario/lotofacil-estrategica.git
cd lotofacil-estrategica
.\setup.ps1

# Linux/Mac (Terminal)
git clone https://github.com/seu-usuario/lotofacil-estrategica.git
cd lotofacil-estrategica
chmod +x setup.sh && ./setup.sh
```

### 3. Configure o Banco de Dados
1. Acesse https://console.neon.tech/
2. Crie um novo projeto (gratuito)
3. Copie a "Connection String"
4. Cole em `api/.env`:
```env
DATABASE_URL=postgresql://usuario:senha@host/database?sslmode=require
```

### 4. Inicie o Sistema
```bash
npm run dev
```

### 5. Acesse o Sistema
- 🌐 Frontend: http://localhost:3000
- 🔧 API: http://localhost:4000
- 💚 Health: http://localhost:4000/health

## ⚡ Comandos Rápidos

```bash
# Desenvolvimento (API + Frontend)
npm run dev

# Apenas API
npm run api:dev

# Apenas Frontend  
npm run frontend:dev

# Instalar tudo
npm run install:all

# Limpar dependências
npm run clean
```

## 🆘 Problemas Comuns

### Node.js não encontrado
- Instale de https://nodejs.org/
- Reinicie o terminal

### Erro de porta ocupada
```bash
# Windows
netstat -ano | findstr :4000
taskkill /PID <numero> /F

# Linux/Mac
lsof -ti:4000 | xargs kill -9
```

### Erro de banco de dados
- Verifique se DATABASE_URL está configurada em `api/.env`
- Teste a conexão no console do Neon

---

🎲 **Pronto! Seu sistema está funcionando!** ✨