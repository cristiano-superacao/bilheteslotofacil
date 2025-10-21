# Dockerfile para LotoFácil Estratégica
FROM node:18-alpine

# Definir diretório de trabalho
WORKDIR /app

# Copiar package.json de ambos os projetos
COPY package*.json ./
COPY api/package*.json ./api/
COPY frontend/package*.json ./frontend/

# Instalar dependências
RUN npm install
RUN cd api && npm install
RUN cd frontend && npm install

# Copiar código fonte
COPY . .

# Expor portas
EXPOSE 4000 3000

# Variáveis de ambiente
ENV NODE_ENV=production
ENV PORT=4000

# Comando de inicialização
CMD ["npm", "run", "dev"]

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:4000/health || exit 1