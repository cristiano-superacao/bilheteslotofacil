const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const Database = require('../database/connection');
const JogosService = require('../services/JogosService');
const router = express.Router();

// Instância global do serviço de jogos
const jogosService = new JogosService();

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

    // Identificar usuário
    const ipAddress = req.ip || req.connection.remoteAddress || '127.0.0.1';
    const userAgent = req.get('User-Agent') || 'unknown';
    req.user = await db.getOrCreateUser(ipAddress, userAgent);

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

// GET /api/jogos/estrategias - Listar estratégias disponíveis
router.get('/estrategias', initializeRequest, async (req, res, next) => {
  try {
    const estrategias = await req.db.getEstrategias();
    
    res.json({
      success: true,
      data: estrategias,
      total: estrategias.length
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/jogos/estrategias/:id - Detalhes de uma estratégia
router.get('/estrategias/:id', [
  param('id').isInt({ min: 1 }).withMessage('ID deve ser um número inteiro positivo')
], checkValidation, initializeRequest, async (req, res, next) => {
  try {
    const estrategia = await req.db.getEstrategiaById(req.params.id);
    
    if (!estrategia) {
      return res.status(404).json({
        success: false,
        error: 'Estratégia não encontrada'
      });
    }

    res.json({
      success: true,
      data: estrategia
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/jogos/gerar - Gerar jogos usando uma estratégia
router.post('/gerar', [
  body('algoritmo').notEmpty().withMessage('Algoritmo é obrigatório'),
  body('quantidade').optional().isInt({ min: 1, max: 50 }).withMessage('Quantidade deve ser entre 1 e 50'),
  body('salvar').optional().isBoolean().withMessage('Salvar deve ser booleano')
], checkValidation, initializeRequest, async (req, res, next) => {
  try {
    const { algoritmo, quantidade = 10, parametros = {}, salvar = false } = req.body;

    // Buscar estratégia por algoritmo
    const estrategias = await req.db.getEstrategias();
    const estrategia = estrategias.find(e => 
      e.algoritmo === algoritmo || 
      e.nome.toLowerCase().includes(algoritmo.toLowerCase()) ||
      algoritmo.toLowerCase().includes(e.algoritmo.toLowerCase())
    );

    if (!estrategia) {
      return res.status(404).json({
        success: false,
        error: 'Estratégia não encontrada',
        algoritmosDisponiveis: estrategias.map(e => e.algoritmo)
      });
    }

    // Gerar jogos
    const jogos = jogosService.gerarJogos(estrategia.algoritmo, quantidade, parametros);
    
    let jogosId = [];
    
    // Salvar jogos no banco se solicitado
    if (salvar) {
      for (const numeros of jogos) {
        const jogo = await req.db.salvarJogo(
          req.user.id,
          estrategia.id,
          numeros,
          quantidade * 3.00
        );
        jogosId.push(jogo.id);
      }
    }

    // Análise dos jogos gerados
    const analises = jogos.map(jogo => jogosService.analisarJogo(jogo));

    res.json({
      success: true,
      data: {
        estrategia: {
          id: estrategia.id,
          nome: estrategia.nome,
          algoritmo: estrategia.algoritmo
        },
        jogos,
        jogosId: salvar ? jogosId : null,
        analises: analises.map(a => a.analise),
        estatisticas: {
          total: jogos.length,
          investimento: quantidade * 3.00,
          salvo: salvar
        }
      },
      message: `${jogos.length} jogos gerados usando ${estrategia.nome}`
    });

  } catch (error) {
    next(error);
  }
});

// POST /api/jogos/apostar - Confirmar apostas de jogos gerados
router.post('/apostar', [
  body('jogosId').isArray({ min: 1 }).withMessage('IDs dos jogos são obrigatórios'),
  body('jogosId.*').isInt({ min: 1 }).withMessage('Cada ID deve ser um número inteiro positivo')
], checkValidation, initializeRequest, async (req, res, next) => {
  try {
    const { jogosId } = req.body;

    const apostas = [];
    let valorTotal = 0;

    for (const jogoId of jogosId) {
      try {
        const aposta = await req.db.salvarAposta(req.user.id, jogoId);
        apostas.push(aposta);
        valorTotal += parseFloat(aposta.valor_aposta || 3.00);
      } catch (error) {
        console.error(`Erro ao salvar aposta para jogo ${jogoId}:`, error);
        // Continuar com os outros jogos
      }
    }

    if (apostas.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Nenhuma aposta pôde ser salva'
      });
    }

    res.json({
      success: true,
      data: {
        apostas,
        estatisticas: {
          totalApostas: apostas.length,
          valorTotal,
          jogosOriginais: jogosId.length,
          sucessoRate: (apostas.length / jogosId.length) * 100
        }
      },
      message: `${apostas.length} apostas confirmadas no histórico`
    });

  } catch (error) {
    next(error);
  }
});

// POST /api/jogos/analisar - Analisar jogos enviados pelo usuário
router.post('/analisar', [
  body('jogos').isArray({ min: 1 }).withMessage('Jogos são obrigatórios'),
  body('jogos.*').isArray({ min: 15, max: 15 }).withMessage('Cada jogo deve ter exatamente 15 números')
], checkValidation, async (req, res, next) => {
  try {
    const { jogos } = req.body;
    
    const resultados = jogos.map((jogo, index) => {
      const analise = jogosService.analisarJogo(jogo);
      return {
        jogo: index + 1,
        numeros: jogo.sort((a, b) => a - b),
        ...analise
      };
    });

    // Estatísticas gerais
    const analisesValidas = resultados.filter(r => r.valido);
    const estatisticasGerais = {
      totalJogos: jogos.length,
      jogosValidos: analisesValidas.length,
      jogosInvalidos: jogos.length - analisesValidas.length,
      mediaPares: analisesValidas.length > 0 ? 
        analisesValidas.reduce((acc, r) => acc + r.analise.pares, 0) / analisesValidas.length : 0,
      mediaSoma: analisesValidas.length > 0 ? 
        analisesValidas.reduce((acc, r) => acc + r.analise.soma, 0) / analisesValidas.length : 0
    };

    res.json({
      success: true,
      data: {
        resultados,
        estatisticasGerais
      }
    });

  } catch (error) {
    next(error);
  }
});

// GET /api/jogos/usuario/estatisticas - Estatísticas do usuário
router.get('/usuario/estatisticas', initializeRequest, async (req, res, next) => {
  try {
    const stats = await req.db.getEstatsHistorico(req.user.id);
    
    res.json({
      success: true,
      data: {
        usuario: {
          id: req.user.id,
          primeiroAcesso: req.user.first_access,
          ultimoAcesso: req.user.last_access,
          totalRequests: req.user.total_requests
        },
        estatisticas: stats
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;