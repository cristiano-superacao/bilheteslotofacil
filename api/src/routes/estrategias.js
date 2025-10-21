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

// GET /api/estrategias - Listar estratégias disponíveis
router.get('/', initializeRequest, async (req, res, next) => {
  try {
    const estrategias = await req.db.getEstrategias();
    
    // Obter estatísticas de uso das estratégias
    const estatisticasUso = await req.db.getEstatisticasEstrategias();
    
    const estrategiasComStats = estrategias.map(estrategia => {
      const stats = estatisticasUso.find(s => s.estrategia_id === estrategia.id) || {};
      
      return {
        id: estrategia.id,
        nome: estrategia.nome,
        algoritmo: estrategia.algoritmo,
        descricao: estrategia.descricao,
        configuracao: estrategia.configuracao_padrao,
        ativa: estrategia.ativa,
        estatisticas: {
          vezesUsada: parseInt(stats.total_uso || 0),
          mediaAcertos: parseFloat(stats.media_acertos || 0),
          melhorResultado: parseInt(stats.melhor_resultado || 0),
          roi: parseFloat(stats.roi || 0)
        },
        recomendada: estrategia.algoritmo === 'atrasados' || estrategia.algoritmo === 'repetidas'
      };
    });

    // Ordenar por recomendação e uso
    estrategiasComStats.sort((a, b) => {
      if (a.recomendada && !b.recomendada) return -1;
      if (!a.recomendada && b.recomendada) return 1;
      return b.estatisticas.vezesUsada - a.estatisticas.vezesUsada;
    });

    res.json({
      success: true,
      data: {
        estrategias: estrategiasComStats,
        total: estrategiasComStats.length,
        recomendacoes: {
          paraIniciantes: estrategiasComStats.filter(e => e.recomendada).slice(0, 2),
          maisUsadas: estrategiasComStats.sort((a, b) => b.estatisticas.vezesUsada - a.estatisticas.vezesUsada).slice(0, 3)
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// GET /api/estrategias/:id - Obter detalhes de uma estratégia
router.get('/:id', initializeRequest, async (req, res, next) => {
  try {
    const { id } = req.params;
    
    if (!Number.isInteger(Number(id))) {
      return res.status(400).json({
        success: false,
        error: 'ID da estratégia deve ser um número inteiro'
      });
    }

    const estrategia = await req.db.getEstrategia(id);
    
    if (!estrategia) {
      return res.status(404).json({
        success: false,
        error: 'Estratégia não encontrada'
      });
    }

    // Obter histórico de resultados dessa estratégia
    const historico = await req.db.getHistoricoEstrategia(id, req.user.id);
    
    // Calcular estatísticas detalhadas
    const stats = {
      totalJogos: historico.length,
      investimentoTotal: historico.reduce((sum, h) => sum + parseFloat(h.valor_aposta || 3), 0),
      ganhosTotal: historico.reduce((sum, h) => sum + parseFloat(h.premio || 0), 0),
      distribuicaoAcertos: {},
      sequenciaResultados: historico.slice(-10).map(h => h.acertos || 0)
    };

    // Distribuição de acertos
    historico.forEach(h => {
      if (h.acertos !== null) {
        stats.distribuicaoAcertos[h.acertos] = (stats.distribuicaoAcertos[h.acertos] || 0) + 1;
      }
    });

    stats.roi = stats.investimentoTotal > 0 ? 
      ((stats.ganhosTotal - stats.investimentoTotal) / stats.investimentoTotal) * 100 : 0;
    stats.mediaAcertos = historico.length > 0 ? 
      historico.reduce((sum, h) => sum + (h.acertos || 0), 0) / historico.length : 0;

    res.json({
      success: true,
      data: {
        estrategia: {
          id: estrategia.id,
          nome: estrategia.nome,
          algoritmo: estrategia.algoritmo,
          descricao: estrategia.descricao,
          configuracao: estrategia.configuracao_padrao,
          ativa: estrategia.ativa,
          criadaEm: estrategia.created_at
        },
        estatisticas: stats,
        historicoRecente: historico.slice(-5).map(h => ({
          data: h.data_aposta,
          numeros: h.numeros,
          acertos: h.acertos,
          premio: h.premio
        }))
      }
    });

  } catch (error) {
    next(error);
  }
});

// POST /api/estrategias/personalizada - Criar estratégia personalizada
router.post('/personalizada', [
  body('nome').trim().isLength({ min: 3, max: 50 }).withMessage('Nome deve ter entre 3 e 50 caracteres'),
  body('descricao').optional().trim().isLength({ max: 200 }).withMessage('Descrição deve ter no máximo 200 caracteres'),
  body('configuracao').isObject().withMessage('Configuração deve ser um objeto'),
  body('configuracao.baseAlgoritmo').isIn(['repetidas', 'par-impar', 'atrasados', 'sequencias', 'colunas']).withMessage('Algoritmo base inválido'),
  body('configuracao.parametros').optional().isObject().withMessage('Parâmetros devem ser um objeto')
], checkValidation, initializeRequest, async (req, res, next) => {
  try {
    const { nome, descricao, configuracao } = req.body;

    // Verificar se já existe estratégia com esse nome para o usuário
    const estrategiaExistente = await req.db.getEstrategiaPersonalizada(req.user.id, nome);
    if (estrategiaExistente) {
      return res.status(409).json({
        success: false,
        error: 'Já existe uma estratégia personalizada com este nome'
      });
    }

    // Validar configuração específica
    const validacaoConfig = validarConfiguracaoEstrategia(configuracao);
    if (!validacaoConfig.valida) {
      return res.status(400).json({
        success: false,
        error: 'Configuração inválida',
        details: validacaoConfig.erros
      });
    }

    // Criar estratégia personalizada
    const novaEstrategia = await req.db.criarEstrategiaPersonalizada({
      nome,
      descricao: descricao || `Estratégia personalizada baseada em ${configuracao.baseAlgoritmo}`,
      usuario_id: req.user.id,
      configuracao,
      algoritmo: `personalizada_${configuracao.baseAlgoritmo}`
    });

    res.status(201).json({
      success: true,
      data: {
        estrategia: novaEstrategia,
        message: 'Estratégia personalizada criada com sucesso'
      }
    });

  } catch (error) {
    next(error);
  }
});

// PUT /api/estrategias/personalizada/:id - Atualizar estratégia personalizada
router.put('/personalizada/:id', [
  body('nome').optional().trim().isLength({ min: 3, max: 50 }).withMessage('Nome deve ter entre 3 e 50 caracteres'),
  body('descricao').optional().trim().isLength({ max: 200 }).withMessage('Descrição deve ter no máximo 200 caracteres'),
  body('configuracao').optional().isObject().withMessage('Configuração deve ser um objeto'),
  body('ativa').optional().isBoolean().withMessage('Ativa deve ser boolean')
], checkValidation, initializeRequest, async (req, res, next) => {
  try {
    const { id } = req.params;
    const atualizacoes = req.body;

    if (!Number.isInteger(Number(id))) {
      return res.status(400).json({
        success: false,
        error: 'ID da estratégia deve ser um número inteiro'
      });
    }

    // Verificar se a estratégia existe e pertence ao usuário
    const estrategia = await req.db.getEstrategiaPersonalizada(req.user.id, null, id);
    if (!estrategia) {
      return res.status(404).json({
        success: false,
        error: 'Estratégia não encontrada ou não pertence ao usuário'
      });
    }

    // Validar nova configuração se fornecida
    if (atualizacoes.configuracao) {
      const validacaoConfig = validarConfiguracaoEstrategia(atualizacoes.configuracao);
      if (!validacaoConfig.valida) {
        return res.status(400).json({
          success: false,
          error: 'Configuração inválida',
          details: validacaoConfig.erros
        });
      }
    }

    // Atualizar estratégia
    const estrategiaAtualizada = await req.db.atualizarEstrategiaPersonalizada(id, atualizacoes);

    res.json({
      success: true,
      data: {
        estrategia: estrategiaAtualizada,
        message: 'Estratégia atualizada com sucesso'
      }
    });

  } catch (error) {
    next(error);
  }
});

// DELETE /api/estrategias/personalizada/:id - Remover estratégia personalizada
router.delete('/personalizada/:id', initializeRequest, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id))) {
      return res.status(400).json({
        success: false,
        error: 'ID da estratégia deve ser um número inteiro'
      });
    }

    // Verificar se a estratégia existe e pertence ao usuário
    const estrategia = await req.db.getEstrategiaPersonalizada(req.user.id, null, id);
    if (!estrategia) {
      return res.status(404).json({
        success: false,
        error: 'Estratégia não encontrada ou não pertence ao usuário'
      });
    }

    // Verificar se há jogos usando esta estratégia
    const jogosComEstrategia = await req.db.getJogosComEstrategia(id);
    if (jogosComEstrategia.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'Não é possível remover estratégia que possui jogos associados',
        details: {
          jogosAssociados: jogosComEstrategia.length
        }
      });
    }

    // Remover estratégia
    await req.db.removerEstrategiaPersonalizada(id);

    res.json({
      success: true,
      message: 'Estratégia personalizada removida com sucesso'
    });

  } catch (error) {
    next(error);
  }
});

// GET /api/estrategias/personalizadas - Listar estratégias personalizadas do usuário
router.get('/personalizadas/lista', initializeRequest, async (req, res, next) => {
  try {
    const estrategias = await req.db.getEstrategiasPersonalizadas(req.user.id);
    
    // Adicionar estatísticas para cada estratégia
    const estrategiasComStats = await Promise.all(
      estrategias.map(async (estrategia) => {
        const historico = await req.db.getHistoricoEstrategia(estrategia.id, req.user.id);
        
        const stats = {
          totalJogos: historico.length,
          mediaAcertos: historico.length > 0 ? 
            historico.reduce((sum, h) => sum + (h.acertos || 0), 0) / historico.length : 0,
          melhorResultado: historico.length > 0 ? 
            Math.max(...historico.map(h => h.acertos || 0)) : 0
        };

        return {
          ...estrategia,
          estatisticas: stats
        };
      })
    );

    res.json({
      success: true,
      data: {
        estrategias: estrategiasComStats,
        total: estrategiasComStats.length
      }
    });

  } catch (error) {
    next(error);
  }
});

// POST /api/estrategias/comparar - Comparar performance de estratégias
router.post('/comparar', [
  body('estrategias').isArray({ min: 2, max: 5 }).withMessage('Deve comparar entre 2 e 5 estratégias'),
  body('estrategias.*').isInt({ min: 1 }).withMessage('IDs de estratégias devem ser números inteiros positivos'),
  body('periodo').optional().isInt({ min: 1, max: 365 }).withMessage('Período deve ser entre 1 e 365 dias')
], checkValidation, initializeRequest, async (req, res, next) => {
  try {
    const { estrategias: idsEstrategias, periodo = 30 } = req.body;

    // Verificar se todas as estratégias existem
    const estrategias = await Promise.all(
      idsEstrategias.map(id => req.db.getEstrategia(id))
    );

    const estrategiasInvalidas = estrategias.filter(e => !e);
    if (estrategiasInvalidas.length > 0) {
      return res.status(404).json({
        success: false,
        error: 'Uma ou mais estratégias não foram encontradas'
      });
    }

    // Obter dados de comparação
    const dataLimite = new Date();
    dataLimite.setDate(dataLimite.getDate() - periodo);

    const comparacao = await Promise.all(
      estrategias.map(async (estrategia) => {
        const historico = await req.db.getHistoricoEstrategiaPeriodo(
          estrategia.id, 
          req.user.id, 
          dataLimite
        );

        const stats = {
          id: estrategia.id,
          nome: estrategia.nome,
          algoritmo: estrategia.algoritmo,
          totalJogos: historico.length,
          investimento: historico.reduce((sum, h) => sum + parseFloat(h.valor_aposta || 3), 0),
          ganhos: historico.reduce((sum, h) => sum + parseFloat(h.premio || 0), 0),
          mediaAcertos: historico.length > 0 ? 
            historico.reduce((sum, h) => sum + (h.acertos || 0), 0) / historico.length : 0,
          melhorResultado: historico.length > 0 ? 
            Math.max(...historico.map(h => h.acertos || 0)) : 0,
          distribuicaoAcertos: {}
        };

        // Distribuição de acertos
        historico.forEach(h => {
          if (h.acertos !== null) {
            stats.distribuicaoAcertos[h.acertos] = (stats.distribuicaoAcertos[h.acertos] || 0) + 1;
          }
        });

        stats.roi = stats.investimento > 0 ? 
          ((stats.ganhos - stats.investimento) / stats.investimento) * 100 : 0;

        return stats;
      })
    );

    // Ranking das estratégias
    const ranking = comparacao
      .sort((a, b) => b.roi - a.roi)
      .map((estrategia, index) => ({
        posicao: index + 1,
        ...estrategia
      }));

    res.json({
      success: true,
      data: {
        comparacao: ranking,
        periodo: `${periodo} dias`,
        melhorEstrategia: ranking[0],
        insights: {
          maiorROI: ranking[0]?.roi || 0,
          maiorMediaAcertos: Math.max(...ranking.map(r => r.mediaAcertos)),
          maisUsada: ranking.reduce((prev, current) => 
            prev.totalJogos > current.totalJogos ? prev : current
          )
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Função auxiliar para validar configuração de estratégia
function validarConfiguracaoEstrategia(configuracao) {
  const erros = [];
  
  if (!configuracao.baseAlgoritmo) {
    erros.push('baseAlgoritmo é obrigatório');
  }

  const algoritmosValidos = ['repetidas', 'par-impar', 'atrasados', 'sequencias', 'colunas'];
  if (!algoritmosValidos.includes(configuracao.baseAlgoritmo)) {
    erros.push('baseAlgoritmo deve ser um dos: ' + algoritmosValidos.join(', '));
  }

  // Validações específicas por algoritmo
  if (configuracao.parametros) {
    switch (configuracao.baseAlgoritmo) {
      case 'atrasados':
        if (configuracao.parametros.limiteConcursos && 
            (!Number.isInteger(configuracao.parametros.limiteConcursos) || 
             configuracao.parametros.limiteConcursos < 1 || 
             configuracao.parametros.limiteConcursos > 100)) {
          erros.push('limiteConcursos deve ser um inteiro entre 1 e 100');
        }
        break;
        
      case 'par-impar':
        if (configuracao.parametros.proporcaoPares && 
            (configuracao.parametros.proporcaoPares < 0 || 
             configuracao.parametros.proporcaoPares > 1)) {
          erros.push('proporcaoPares deve ser entre 0 e 1');
        }
        break;
    }
  }

  return {
    valida: erros.length === 0,
    erros
  };
}

module.exports = router;