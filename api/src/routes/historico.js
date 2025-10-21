const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Database = require('../database/connection');
const router = express.Router();

// Middleware para verificar erros de validação
const checkValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Dados inválidos',
      details: errors.array()
    });
  }
  next();
};

// Middleware para inicializar banco e usuário
const initializeRequest = async (req, res, next) => {
  try {
    const db = new Database();
    await db.init();
    req.db = db;

    const ipAddress = req.ip || req.connection.remoteAddress || '127.0.0.1';
    const userAgent = req.get('User-Agent') || 'unknown';
    req.user = await req.db.getOrCreateUser(ipAddress, userAgent);

    next();
  } catch (error) {
    console.error('Erro ao inicializar request:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor',
      code: 'DATABASE_ERROR'
    });
  }
};

// GET /api/historico - Buscar histórico do usuário
router.get('/', [
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit deve ser entre 1 e 100'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page deve ser maior que 0'),
  query('status').optional().isIn(['pendente', 'conferido', 'premiado']).withMessage('Status inválido')
], checkValidation, initializeRequest, async (req, res, next) => {
  try {
    const { limit = 50, page = 1, status } = req.query;
    const offset = (page - 1) * limit;

    // Buscar histórico
    let historico = await req.db.getHistorico(req.user.id, limit, offset);
    
    // Filtrar por status se especificado
    if (status) {
      historico = historico.filter(item => item.status === status);
    }

    // Buscar estatísticas
    const stats = await req.db.getEstatsHistorico(req.user.id);

    // Formatar dados
    const historicoFormatado = historico.map(item => ({
      id: item.id,
      data: item.data_aposta || item.created_at.toISOString().split('T')[0],
      estrategia: {
        nome: item.estrategia_nome,
        algoritmo: item.estrategia_algoritmo
      },
      numeros: item.numeros,
      investimento: parseFloat(item.valor_aposta || 3.00),
      acertos: item.acertos,
      premio: parseFloat(item.premio || 0),
      status: item.status,
      dataGeracao: item.data_geracao
    }));

    res.json({
      success: true,
      data: {
        historico: historicoFormatado,
        estatisticas: stats,
        paginacao: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: historicoFormatado.length,
          hasMore: historicoFormatado.length === limit
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// POST /api/historico/conferir - Conferir resultados
router.post('/conferir', [
  body('concurso').isInt({ min: 1 }).withMessage('Concurso deve ser um número inteiro positivo'),
  body('numerosSorteados').isArray({ min: 15, max: 15 }).withMessage('Deve conter exatamente 15 números sorteados'),
  body('numerosSorteados.*').isInt({ min: 1, max: 25 }).withMessage('Números devem ser entre 1 e 25')
], checkValidation, initializeRequest, async (req, res, next) => {
  try {
    const { concurso, numerosSorteados } = req.body;

    // Verificar se não há números duplicados
    const numerosUnicos = new Set(numerosSorteados);
    if (numerosUnicos.size !== 15) {
      return res.status(400).json({
        success: false,
        error: 'Números sorteados não podem ter duplicatas'
      });
    }

    // Conferir resultados
    const resultado = await req.db.conferirResultados(concurso, numerosSorteados);
    
    // Buscar histórico atualizado para mostrar os novos resultados
    const historicoAtualizado = await req.db.getHistorico(req.user.id, 10);
    const apostasConferidas = historicoAtualizado.filter(h => h.resultado_concurso === concurso);

    // Estatísticas do resultado
    const estatisticasResultado = {
      concurso,
      numerosSorteados: numerosSorteados.sort((a, b) => a - b),
      totalApostasConferidas: resultado.totalConferidas,
      apostasDoUsuario: apostasConferidas.length,
      distribuicaoAcertos: {}
    };

    // Calcular distribuição de acertos
    apostasConferidas.forEach(aposta => {
      const acertos = aposta.acertos;
      estatisticasResultado.distribuicaoAcertos[acertos] = 
        (estatisticasResultado.distribuicaoAcertos[acertos] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        resultado: estatisticasResultado,
        apostasConferidas,
        melhorResultado: apostasConferidas.length > 0 ? 
          Math.max(...apostasConferidas.map(a => a.acertos || 0)) : 0
      },
      message: `Resultados do concurso ${concurso} conferidos. ${resultado.totalConferidas} apostas atualizadas.`
    });

  } catch (error) {
    next(error);
  }
});

// DELETE /api/historico/limpar - Limpar histórico do usuário
router.delete('/limpar', initializeRequest, async (req, res, next) => {
  try {
    await req.db.limparHistoricoUsuario(req.user.id);

    res.json({
      success: true,
      message: 'Histórico limpo com sucesso'
    });

  } catch (error) {
    next(error);
  }
});

// GET /api/historico/estatisticas - Estatísticas detalhadas
router.get('/estatisticas', initializeRequest, async (req, res, next) => {
  try {
    const stats = await req.db.getEstatsHistorico(req.user.id);
    const historico = await req.db.getHistorico(req.user.id, 1000); // Buscar mais dados para análise

    // Análises adicionais
    const analises = {
      // Distribuição de acertos
      distribuicaoAcertos: {},
      
      // Performance por estratégia
      performancePorEstrategia: {},
      
      // Evolução temporal
      evolucaoTemporal: [],
      
      // Padrões de números
      numerosFrequentes: {},
      
      // Análise de investimento
      retornoInvestimento: {
        roi: stats.total_investido > 0 ? 
          ((stats.total_ganhos - stats.total_investido) / stats.total_investido) * 100 : 0,
        breakEvenPoint: stats.total_investido > 0 ? 
          stats.total_investido - stats.total_ganhos : 0
      }
    };

    // Calcular distribuição de acertos
    historico.forEach(item => {
      if (item.acertos !== null) {
        analises.distribuicaoAcertos[item.acertos] = 
          (analises.distribuicaoAcertos[item.acertos] || 0) + 1;
      }
    });

    // Performance por estratégia
    historico.forEach(item => {
      const estrategia = item.estrategia_nome;
      if (!analises.performancePorEstrategia[estrategia]) {
        analises.performancePorEstrategia[estrategia] = {
          jogos: 0,
          investimento: 0,
          ganhos: 0,
          melhorAcerto: 0,
          mediaAcertos: 0
        };
      }
      
      const perf = analises.performancePorEstrategia[estrategia];
      perf.jogos++;
      perf.investimento += parseFloat(item.valor_aposta || 3);
      perf.ganhos += parseFloat(item.premio || 0);
      perf.melhorAcerto = Math.max(perf.melhorAcerto, item.acertos || 0);
    });

    // Calcular média de acertos por estratégia
    Object.keys(analises.performancePorEstrategia).forEach(estrategia => {
      const perf = analises.performancePorEstrategia[estrategia];
      const acertosTotal = historico
        .filter(h => h.estrategia_nome === estrategia && h.acertos !== null)
        .reduce((sum, h) => sum + h.acertos, 0);
      perf.mediaAcertos = perf.jogos > 0 ? acertosTotal / perf.jogos : 0;
      perf.roi = perf.investimento > 0 ? 
        ((perf.ganhos - perf.investimento) / perf.investimento) * 100 : 0;
    });

    // Números mais frequentes
    historico.forEach(item => {
      if (item.numeros) {
        item.numeros.forEach(numero => {
          analises.numerosFrequentes[numero] = 
            (analises.numerosFrequentes[numero] || 0) + 1;
        });
      }
    });

    res.json({
      success: true,
      data: {
        estatisticasGerais: stats,
        analises,
        insights: {
          estrategiaMaisUsada: Object.keys(analises.performancePorEstrategia)
            .reduce((a, b) => 
              analises.performancePorEstrategia[a].jogos > analises.performancePorEstrategia[b].jogos ? a : b, 
              Object.keys(analises.performancePorEstrategia)[0]
            ),
          numeroMaisFrequente: Object.keys(analises.numerosFrequentes)
            .reduce((a, b) => 
              analises.numerosFrequentes[a] > analises.numerosFrequentes[b] ? a : b,
              Object.keys(analises.numerosFrequentes)[0]
            ),
          tendencias: analises.retornoInvestimento.roi > 0 ? 'positiva' : 'negativa'
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// GET /api/historico/exportar - Exportar dados (JSON)
router.get('/exportar', [
  query('formato').optional().isIn(['json', 'csv']).withMessage('Formato deve ser json ou csv')
], checkValidation, initializeRequest, async (req, res, next) => {
  try {
    const { formato = 'json' } = req.query;
    
    const historico = await req.db.getHistorico(req.user.id, 1000);
    const stats = await req.db.getEstatsHistorico(req.user.id);

    const dadosExportacao = {
      usuario: {
        id: req.user.id,
        exportadoEm: new Date().toISOString()
      },
      estatisticas: stats,
      historico: historico.map(item => ({
        id: item.id,
        data: item.data_aposta,
        estrategia: item.estrategia_nome,
        numeros: item.numeros,
        investimento: item.valor_aposta,
        acertos: item.acertos,
        premio: item.premio,
        status: item.status
      }))
    };

    if (formato === 'csv') {
      // Implementar conversão para CSV se necessário
      const csv = convertToCSV(dadosExportacao.historico);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=historico_lotofacil.csv');
      res.send(csv);
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=historico_lotofacil.json');
      res.json(dadosExportacao);
    }

  } catch (error) {
    next(error);
  }
});

// Função auxiliar para converter para CSV
function convertToCSV(data) {
  if (!data.length) return '';
  
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        return Array.isArray(value) ? `"${value.join(';')}"` : `"${value}"`;
      }).join(',')
    )
  ].join('\n');
  
  return csvContent;
}

module.exports = router;