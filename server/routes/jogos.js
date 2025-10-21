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

// Middleware para identificar usuário
router.use(async (req, res, next) => {
  try {
    const ipAddress = req.ip || req.connection.remoteAddress || '127.0.0.1';
    const userAgent = req.get('User-Agent') || 'unknown';
    req.user = await req.db.getUser(ipAddress, userAgent);
    next();
  } catch (error) {
    res.status(500).json({ error: 'Erro ao identificar usuário' });
  }
});

// GET /api/jogos/estrategias - Lista todas as estratégias disponíveis
router.get('/estrategias', async (req, res) => {
  try {
    const estrategias = await req.db.getEstrategias();
    res.json(estrategias);
  } catch (error) {
    console.error('Erro ao buscar estratégias:', error);
    res.status(500).json({ error: 'Erro ao buscar estratégias' });
  }
});

// POST /api/jogos/gerar - Gera jogos usando uma estratégia
router.post('/gerar', async (req, res) => {
  try {
    const { estrategia, quantidade = 10 } = req.body;

    if (!estrategia) {
      return res.status(400).json({ error: 'Estratégia é obrigatória' });
    }

    // Buscar ID da estratégia
    const estrategias = await req.db.getEstrategias();
    const estrategiaObj = estrategias.find(e => 
      e.nome.toLowerCase().includes(estrategia.toLowerCase()) ||
      estrategia.includes(e.nome.toLowerCase())
    );

    if (!estrategiaObj) {
      return res.status(404).json({ error: 'Estratégia não encontrada' });
    }

    // Gerar jogos usando as mesmas lógicas do frontend
    const jogos = gerarJogosPorEstrategia(estrategia, quantidade);
    
    // Salvar jogos no banco
    const jogosId = [];
    for (const numeros of jogos) {
      const jogo = await req.db.salvarJogo(
        req.user.id, 
        estrategiaObj.id, 
        numeros, 
        quantidade * 3.00
      );
      jogosId.push(jogo.id);
    }

    res.json({
      success: true,
      estrategia: estrategiaObj.nome,
      jogos,
      jogosId,
      investimento: quantidade * 3.00,
      message: `${quantidade} jogos gerados com sucesso usando ${estrategiaObj.nome}`
    });

  } catch (error) {
    console.error('Erro ao gerar jogos:', error);
    res.status(500).json({ error: 'Erro ao gerar jogos' });
  }
});

// POST /api/jogos/apostar - Confirma aposta nos jogos gerados
router.post('/apostar', async (req, res) => {
  try {
    const { jogosId } = req.body;

    if (!jogosId || !Array.isArray(jogosId)) {
      return res.status(400).json({ error: 'IDs dos jogos são obrigatórios' });
    }

    const apostas = [];
    for (const jogoId of jogosId) {
      const aposta = await req.db.salvarAposta(req.user.id, jogoId);
      apostas.push(aposta);
    }

    res.json({
      success: true,
      apostas,
      totalInvestido: apostas.length * 3.00,
      message: `${apostas.length} apostas confirmadas no histórico`
    });

  } catch (error) {
    console.error('Erro ao confirmar apostas:', error);
    res.status(500).json({ error: 'Erro ao confirmar apostas' });
  }
});

// Funções auxiliares para geração de jogos (mesma lógica do frontend)
function gerarJogosPorEstrategia(estrategia, quantidade) {
  switch (estrategia.toLowerCase()) {
    case 'repetidas':
    case 'poder das repetidas':
      return estrategiaRepetidas(quantidade);
    case 'par-impar':
    case 'equilíbrio par/ímpar':
      return estrategiaParImpar(quantidade);
    case 'atrasados':
    case 'números atrasados':
      return estrategiaAtrasados(quantidade);
    default:
      return estrategiaAleatoria(quantidade);
  }
}

function estrategiaRepetidas(quantidade) {
  const numerosBase = [2, 5, 9, 13, 18, 21]; // Simula últimos números
  return generateMultipleGames(quantidade, numerosBase, 0.6);
}

function estrategiaParImpar(quantidade) {
  const games = [];
  for (let i = 0; i < quantidade; i++) {
    const parCount = Math.random() > 0.5 ? 7 : 8;
    const imparCount = 15 - parCount;
    
    const pares = getRandomNumbers([2,4,6,8,10,12,14,16,18,20,22,24], parCount);
    const impares = getRandomNumbers([1,3,5,7,9,11,13,15,17,19,21,23,25], imparCount);
    
    games.push([...pares, ...impares].sort((a,b) => a-b));
  }
  return games;
}

function estrategiaAtrasados(quantidade) {
  const atrasados = [1, 7, 11, 14, 17, 19, 23, 25]; // Simula números atrasados
  return generateMultipleGames(quantidade, atrasados, 0.7);
}

function estrategiaAleatoria(quantidade) {
  return generateMultipleGames(quantidade, [], 0);
}

function generateMultipleGames(count, preferredNumbers, preference = 0.5) {
  const games = [];
  for (let i = 0; i < count; i++) {
    games.push(generateSingleGame(preferredNumbers, preference));
  }
  return games;
}

function generateSingleGame(preferredNumbers = [], preference = 0.3) {
  const allNumbers = Array.from({length: 25}, (_, i) => i + 1);
  const game = [];

  // Adiciona números preferenciais
  const preferredCount = Math.floor(15 * preference);
  const selectedPreferred = getRandomNumbers(preferredNumbers, Math.min(preferredCount, preferredNumbers.length));
  game.push(...selectedPreferred);

  // Completa com números aleatórios
  const remaining = allNumbers.filter(n => !game.includes(n));
  const needed = 15 - game.length;
  const selectedRemaining = getRandomNumbers(remaining, needed);
  game.push(...selectedRemaining);

  return game.sort((a, b) => a - b);
}

function getRandomNumbers(array, count) {
  const shuffled = [...array].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

module.exports = router;