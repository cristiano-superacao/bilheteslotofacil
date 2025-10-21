const express = require('express');
const Database = require('../database');
const router = express.Router();

// Middleware para inicializar banco e usuário (mesmo do jogos.js)
router.use(async (req, res, next) => {
  try {
    if (!req.db) {
      req.db = new Database();
      await req.db.init();
    }
    
    const ipAddress = req.ip || req.connection.remoteAddress || '127.0.0.1';
    const userAgent = req.get('User-Agent') || 'unknown';
    req.user = await req.db.getUser(ipAddress, userAgent);
    
    next();
  } catch (error) {
    res.status(500).json({ error: 'Erro ao conectar com banco de dados' });
  }
});

// GET /api/historico - Busca histórico do usuário
router.get('/', async (req, res) => {
  try {
    const { limit = 50, page = 1 } = req.query;
    const offset = (page - 1) * limit;
    
    const historico = await req.db.getHistorico(req.user.id, limit);
    
    // Formatar dados para compatibilidade com frontend
    const historicoFormatado = historico.map(item => ({
      id: item.id,
      data: item.data_aposta || item.created_at.toISOString().split('T')[0],
      estrategia: item.estrategia_nome,
      numeros: item.numeros,
      investimento: parseFloat(item.valor_aposta || 3.00),
      acertos: item.acertos,
      premio: parseFloat(item.premio || 0),
      status: item.status
    }));

    // Calcular estatísticas
    const stats = {
      totalApostas: historicoFormatado.length,
      totalInvestido: historicoFormatado.reduce((sum, item) => sum + item.investimento, 0),
      totalGanhos: historicoFormatado.reduce((sum, item) => sum + item.premio, 0),
      saldoGeral: 0
    };
    stats.saldoGeral = stats.totalGanhos - stats.totalInvestido;

    res.json({
      success: true,
      historico: historicoFormatado,
      stats,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: historicoFormatado.length
      }
    });

  } catch (error) {
    console.error('Erro ao buscar histórico:', error);
    res.status(500).json({ error: 'Erro ao buscar histórico' });
  }
});

// POST /api/historico/conferir - Confere resultados com números sorteados
router.post('/conferir', async (req, res) => {
  try {
    const { concurso, numerosSorteados } = req.body;

    if (!concurso || !numerosSorteados || !Array.isArray(numerosSorteados)) {
      return res.status(400).json({ 
        error: 'Concurso e números sorteados são obrigatórios' 
      });
    }

    if (numerosSorteados.length !== 15) {
      return res.status(400).json({ 
        error: 'Deve conter exatamente 15 números sorteados' 
      });
    }

    // Conferir resultados
    await req.db.conferirResultados(concurso, numerosSorteados);

    // Buscar histórico atualizado
    const historico = await req.db.getHistorico(req.user.id);
    
    res.json({
      success: true,
      message: `Resultados do concurso ${concurso} conferidos com sucesso`,
      concurso,
      numerosSorteados,
      totalConferido: historico.filter(h => h.resultado_concurso === concurso).length
    });

  } catch (error) {
    console.error('Erro ao conferir resultados:', error);
    res.status(500).json({ error: 'Erro ao conferir resultados' });
  }
});

// DELETE /api/historico/limpar - Limpa histórico do usuário
router.delete('/limpar', async (req, res) => {
  try {
    await req.db.sql`
      DELETE FROM historico_apostas WHERE usuario_id = ${req.user.id}
    `;

    await req.db.sql`
      DELETE FROM jogos WHERE usuario_id = ${req.user.id}
    `;

    res.json({
      success: true,
      message: 'Histórico limpo com sucesso'
    });

  } catch (error) {
    console.error('Erro ao limpar histórico:', error);
    res.status(500).json({ error: 'Erro ao limpar histórico' });
  }
});

// GET /api/historico/stats - Estatísticas detalhadas
router.get('/stats', async (req, res) => {
  try {
    const historico = await req.db.getHistorico(req.user.id);
    
    const stats = {
      totalApostas: historico.length,
      totalJogos: historico.length,
      totalInvestido: historico.reduce((sum, item) => sum + parseFloat(item.valor_aposta || 3), 0),
      totalGanhos: historico.reduce((sum, item) => sum + parseFloat(item.premio || 0), 0)
    };

    // Distribuição de acertos
    const distribuicaoAcertos = {};
    historico.forEach(item => {
      if (item.acertos !== null) {
        distribuicaoAcertos[item.acertos] = (distribuicaoAcertos[item.acertos] || 0) + 1;
      }
    });

    // Performance por estratégia
    const performancePorEstrategia = {};
    historico.forEach(item => {
      if (!performancePorEstrategia[item.estrategia_nome]) {
        performancePorEstrategia[item.estrategia_nome] = {
          jogos: 0,
          investimento: 0,
          ganhos: 0,
          melhorAcerto: 0
        };
      }
      
      const estrategia = performancePorEstrategia[item.estrategia_nome];
      estrategia.jogos++;
      estrategia.investimento += parseFloat(item.valor_aposta || 3);
      estrategia.ganhos += parseFloat(item.premio || 0);
      estrategia.melhorAcerto = Math.max(estrategia.melhorAcerto, item.acertos || 0);
    });

    stats.saldoGeral = stats.totalGanhos - stats.totalInvestido;
    stats.distribuicaoAcertos = distribuicaoAcertos;
    stats.performancePorEstrategia = performancePorEstrategia;

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    res.status(500).json({ error: 'Erro ao buscar estatísticas' });
  }
});

module.exports = router;