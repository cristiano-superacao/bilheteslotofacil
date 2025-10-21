const express = require('express');
const Database = require('../database');
const router = express.Router();

// Middleware para inicializar banco
router.use(async (req, res, next) => {
  try {
    if (!req.db) {
      req.db = new Database();
      await req.db.init();
    }
    next();
  } catch (error) {
    res.status(500).json({ error: 'Erro ao conectar com banco de dados' });
  }
});

// GET /api/estrategias - Lista todas as estratégias disponíveis
router.get('/', async (req, res) => {
  try {
    const estrategias = await req.db.getEstrategias();
    res.json({
      success: true,
      estrategias
    });
  } catch (error) {
    console.error('Erro ao buscar estratégias:', error);
    res.status(500).json({ error: 'Erro ao buscar estratégias' });
  }
});

// GET /api/estrategias/:id/stats - Estatísticas de uma estratégia específica
router.get('/:id/stats', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Buscar estatísticas da estratégia
    const stats = await req.db.sql`
      SELECT 
        COUNT(*) as total_jogos,
        AVG(ha.acertos) as media_acertos,
        MAX(ha.acertos) as melhor_acerto,
        SUM(ha.valor_aposta) as total_investido,
        SUM(ha.premio) as total_ganhos
      FROM historico_apostas ha
      JOIN jogos j ON ha.jogo_id = j.id
      WHERE j.estrategia_id = ${id}
    `;

    // Distribuição de acertos para esta estratégia
    const distribuicao = await req.db.sql`
      SELECT 
        ha.acertos,
        COUNT(*) as quantidade
      FROM historico_apostas ha
      JOIN jogos j ON ha.jogo_id = j.id
      WHERE j.estrategia_id = ${id} AND ha.acertos IS NOT NULL
      GROUP BY ha.acertos
      ORDER BY ha.acertos
    `;

    res.json({
      success: true,
      estrategiaId: id,
      stats: stats[0] || {},
      distribuicaoAcertos: distribuicao.reduce((acc, item) => {
        acc[item.acertos] = item.quantidade;
        return acc;
      }, {})
    });

  } catch (error) {
    console.error('Erro ao buscar estatísticas da estratégia:', error);
    res.status(500).json({ error: 'Erro ao buscar estatísticas da estratégia' });
  }
});

// POST /api/estrategias/analise - Análise comparativa de estratégias
router.post('/analise', async (req, res) => {
  try {
    const { estrategiaIds = [] } = req.body;
    
    if (!Array.isArray(estrategiaIds) || estrategiaIds.length === 0) {
      return res.status(400).json({ error: 'IDs das estratégias são obrigatórios' });
    }

    const analisePromises = estrategiaIds.map(async (id) => {
      const [stats] = await req.db.sql`
        SELECT 
          e.nome,
          COUNT(ha.*) as total_jogos,
          AVG(ha.acertos) as media_acertos,
          MAX(ha.acertos) as melhor_acerto,
          SUM(ha.valor_aposta) as total_investido,
          SUM(ha.premio) as total_ganhos,
          COUNT(CASE WHEN ha.acertos >= 11 THEN 1 END) as jogos_premiados
        FROM estrategias e
        LEFT JOIN jogos j ON e.id = j.estrategia_id
        LEFT JOIN historico_apostas ha ON j.id = ha.jogo_id
        WHERE e.id = ${id}
        GROUP BY e.id, e.nome
      `;

      return {
        estrategiaId: id,
        nome: stats?.nome || 'Estratégia não encontrada',
        totalJogos: parseInt(stats?.total_jogos || 0),
        mediaAcertos: parseFloat(stats?.media_acertos || 0),
        melhorAcerto: parseInt(stats?.melhor_acerto || 0),
        totalInvestido: parseFloat(stats?.total_investido || 0),
        totalGanhos: parseFloat(stats?.total_ganhos || 0),
        jogosPremiados: parseInt(stats?.jogos_premiados || 0),
        eficiencia: stats?.total_jogos > 0 ? 
          (parseFloat(stats?.total_ganhos || 0) / parseFloat(stats?.total_investido || 1)) * 100 : 0
      };
    });

    const analises = await Promise.all(analisePromises);
    
    // Ranking por eficiência
    const ranking = analises
      .filter(a => a.totalJogos > 0)
      .sort((a, b) => b.eficiencia - a.eficiencia);

    res.json({
      success: true,
      analises,
      ranking,
      recomendacao: ranking[0] || null
    });

  } catch (error) {
    console.error('Erro na análise comparativa:', error);
    res.status(500).json({ error: 'Erro na análise comparativa' });
  }
});

// GET /api/estrategias/insights - Insights e recomendações baseadas em dados
router.get('/insights', async (req, res) => {
  try {
    // Estratégia com melhor performance geral
    const [melhorEstrategia] = await req.db.sql`
      SELECT 
        e.nome,
        COUNT(ha.*) as total_jogos,
        AVG(ha.acertos) as media_acertos,
        SUM(ha.premio) / NULLIF(SUM(ha.valor_aposta), 0) * 100 as roi_percentual
      FROM estrategias e
      JOIN jogos j ON e.id = j.estrategia_id
      JOIN historico_apostas ha ON j.id = ha.jogo_id
      WHERE ha.acertos IS NOT NULL
      GROUP BY e.id, e.nome
      HAVING COUNT(ha.*) > 0
      ORDER BY roi_percentual DESC
      LIMIT 1
    `;

    // Números mais sorteados em cada estratégia
    const padroesPorEstrategia = await req.db.sql`
      SELECT 
        e.nome as estrategia,
        UNNEST(j.numeros) as numero,
        COUNT(*) as frequencia
      FROM estrategias e
      JOIN jogos j ON e.id = j.estrategia_id
      GROUP BY e.nome, numero
      ORDER BY e.nome, frequencia DESC
    `;

    // Agrupar padrões por estratégia
    const padroes = padroesPorEstrategia.reduce((acc, item) => {
      if (!acc[item.estrategia]) {
        acc[item.estrategia] = [];
      }
      acc[item.estrategia].push({
        numero: item.numero,
        frequencia: item.frequencia
      });
      return acc;
    }, {});

    // Top 5 números mais usados em cada estratégia
    Object.keys(padroes).forEach(estrategia => {
      padroes[estrategia] = padroes[estrategia].slice(0, 5);
    });

    const insights = {
      melhorEstrategia: melhorEstrategia || null,
      padroesPorEstrategia: padroes,
      recomendacoes: [
        'Diversificar estratégias pode reduzir riscos',
        'Acompanhe os resultados oficiais regularmente',
        'Considere o equilíbrio entre pares e ímpares',
        'Analise padrões de números atrasados'
      ]
    };

    res.json({
      success: true,
      insights
    });

  } catch (error) {
    console.error('Erro ao buscar insights:', error);
    res.status(500).json({ error: 'Erro ao buscar insights' });
  }
});

module.exports = router;