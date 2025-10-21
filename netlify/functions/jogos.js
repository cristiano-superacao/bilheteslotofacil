const Database = require('../../server/database');

// Função auxiliar para CORS
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept, Authorization, Cache-Control',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT, DELETE',
  'Content-Type': 'application/json'
};

// Função para identificar usuário
async function getUser(db, event) {
  const ipAddress = event.headers['x-forwarded-for'] || event.headers['client-ip'] || '127.0.0.1';
  const userAgent = event.headers['user-agent'] || 'unknown';
  return await db.getUser(ipAddress, userAgent);
}

exports.handler = async (event, context) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: ''
    };
  }

  try {
    const db = new Database();
    await db.init();
    
    const user = await getUser(db, event);
    const path = event.path.replace('/.netlify/functions/api/jogos', '');
    const method = event.httpMethod;

    // GET /estrategias
    if (path === '/estrategias' && method === 'GET') {
      const estrategias = await db.getEstrategias();
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify(estrategias)
      };
    }

    // POST /gerar
    if (path === '/gerar' && method === 'POST') {
      const { estrategia, quantidade = 10 } = JSON.parse(event.body || '{}');

      if (!estrategia) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: 'Estratégia é obrigatória' })
        };
      }

      // Buscar estratégia
      const estrategias = await db.getEstrategias();
      const estrategiaObj = estrategias.find(e => 
        e.nome.toLowerCase().includes(estrategia.toLowerCase()) ||
        estrategia.includes(e.nome.toLowerCase())
      );

      if (!estrategiaObj) {
        return {
          statusCode: 404,
          headers: corsHeaders,
          body: JSON.stringify({ error: 'Estratégia não encontrada' })
        };
      }

      // Gerar jogos (usar mesmas funções do server)
      const jogos = gerarJogosPorEstrategia(estrategia, quantidade);
      
      // Salvar no banco
      const jogosId = [];
      for (const numeros of jogos) {
        const jogo = await db.salvarJogo(user.id, estrategiaObj.id, numeros, quantidade * 3.00);
        jogosId.push(jogo.id);
      }

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          success: true,
          estrategia: estrategiaObj.nome,
          jogos,
          jogosId,
          investimento: quantidade * 3.00,
          message: `${quantidade} jogos gerados com sucesso`
        })
      };
    }

    // POST /apostar
    if (path === '/apostar' && method === 'POST') {
      const { jogosId } = JSON.parse(event.body || '{}');

      if (!jogosId || !Array.isArray(jogosId)) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: 'IDs dos jogos são obrigatórios' })
        };
      }

      const apostas = [];
      for (const jogoId of jogosId) {
        const aposta = await db.salvarAposta(user.id, jogoId);
        apostas.push(aposta);
      }

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          success: true,
          apostas,
          totalInvestido: apostas.length * 3.00,
          message: `${apostas.length} apostas confirmadas`
        })
      };
    }

    return {
      statusCode: 404,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Endpoint não encontrado' })
    };

  } catch (error) {
    console.error('Erro na function jogos:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Erro interno do servidor' })
    };
  }
};

// Funções auxiliares (mesmas do server/routes/jogos.js)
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
  const numerosBase = [2, 5, 9, 13, 18, 21];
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
  const atrasados = [1, 7, 11, 14, 17, 19, 23, 25];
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

  const preferredCount = Math.floor(15 * preference);
  const selectedPreferred = getRandomNumbers(preferredNumbers, Math.min(preferredCount, preferredNumbers.length));
  game.push(...selectedPreferred);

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