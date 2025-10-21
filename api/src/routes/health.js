const express = require('express');
const Database = require('../database/connection');
const router = express.Router();

// GET /health - Health check completo
router.get('/', async (req, res) => {
  try {
    const db = new Database();
    const dbHealth = await db.healthCheck();
    
    const healthInfo = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '1.0.0',
      database: dbHealth,
      memory: process.memoryUsage(),
      system: {
        platform: process.platform,
        nodeVersion: process.version,
        pid: process.pid
      }
    };

    // Se banco não está saudável, marcar como unhealthy
    if (dbHealth.status !== 'healthy') {
      healthInfo.status = 'unhealthy';
      return res.status(503).json(healthInfo);
    }

    res.json(healthInfo);

  } catch (error) {
    console.error('Health check error:', error);
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message,
      database: {
        status: 'error',
        error: error.message
      }
    });
  }
});

// GET /health/ready - Readiness probe (para Kubernetes/Docker)
router.get('/ready', async (req, res) => {
  try {
    const db = new Database();
    await db.sql`SELECT 1`;
    res.status(200).json({ status: 'ready' });
  } catch (error) {
    res.status(503).json({ status: 'not ready', error: error.message });
  }
});

// GET /health/live - Liveness probe
router.get('/live', (req, res) => {
  res.status(200).json({ 
    status: 'alive', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

module.exports = router;