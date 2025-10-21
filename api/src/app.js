const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const Database = require('./database/connection');
const errorHandler = require('./middleware/errorHandler');
const logger = require('./middleware/logger');

// Routes
const jogosRoutes = require('./routes/jogos');
const historicoRoutes = require('./routes/historico');
const estrategiasRoutes = require('./routes/estrategias');
const healthRoutes = require('./routes/health');

const app = express();
const PORT = process.env.PORT || 4000;

// Trust proxy for correct IP detection
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Permitir requests do frontend
  crossOriginEmbedderPolicy: false
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // máximo 100 requests por IP
  message: {
    error: 'Muitas tentativas. Tente novamente em 15 minutos.',
    code: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/', limiter);

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Permitir requests sem origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:8000',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:8000',
      'http://127.0.0.1:5500', // Live Server
      'https://lotofacil-estrategica.netlify.app'
    ];
    
    // Em desenvolvimento, permitir qualquer localhost
    if (process.env.NODE_ENV === 'development' && origin.includes('localhost')) {
      return callback(null, true);
    }
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Não permitido pelo CORS'), false);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression
app.use(compression());

// Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// Custom logger middleware
app.use(logger);

// Health check (antes do prefixo /api)
app.use('/health', healthRoutes);

// API Routes
app.use('/api/jogos', jogosRoutes);
app.use('/api/historico', historicoRoutes);
app.use('/api/estrategias', estrategiasRoutes);

// API Info
app.get('/api', (req, res) => {
  res.json({
    name: 'LotoFácil Estratégica API',
    version: '1.0.0',
    description: 'API para análise estatística da Lotofácil',
    endpoints: {
      jogos: '/api/jogos',
      historico: '/api/historico',
      estrategias: '/api/estrategias',
      health: '/health'
    },
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint não encontrado',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use(errorHandler);

// Initialize database and start server
async function startServer() {
  try {
    // Initialize database
    const db = new Database();
    await db.init();
    console.log('✅ Banco de dados inicializado');
    
    // Start server
    const server = app.listen(PORT, () => {
      console.log(`🚀 API rodando em http://localhost:${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
      console.log(`📚 API info: http://localhost:${PORT}/api`);
      console.log(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('SIGTERM recebido, encerrando servidor...');
      server.close(() => {
        console.log('Servidor encerrado');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('SIGINT recebido, encerrando servidor...');
      server.close(() => {
        console.log('Servidor encerrado');
        process.exit(0);
      });
    });

  } catch (error) {
    console.error('❌ Erro ao iniciar servidor:', error);
    process.exit(1);
  }
}

// Start server if this file is run directly
if (require.main === module) {
  startServer();
}

module.exports = app;