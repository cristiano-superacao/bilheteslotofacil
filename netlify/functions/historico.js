const Database = require('../../server/database');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept, Authorization, Cache-Control',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT, DELETE',
  'Content-Type': 'application/json'
};

async function getUser(db, event) {
  const ipAddress = event.headers['x-forwarded-for'] || event.headers['client-ip'] || '127.0.0.1';
  const userAgent = event.headers['user-agent'] || 'unknown';
  return await db.getUser(ipAddress, userAgent);
}

exports.handler = async (event, context) => {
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
    const path = event.path.replace('/.netlify/functions/api/historico', '');
    const method = event.httpMethod;

    // GET / - Buscar histórico
    if (path === '' && method === 'GET') {
      const { limit = 50, page = 1 } = event.queryStringParameters || {};
      
      const historico = await db.getHistorico(user.id, limit);
      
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

      const stats = {
        totalApostas: historicoFormatado.length,
        totalInvestido: historicoFormatado.reduce((sum, item) => sum + item.investimento, 0),
        totalGanhos: historicoFormatado.reduce((sum, item) => sum + item.premio, 0),
        saldoGeral: 0
      };
      stats.saldoGeral = stats.totalGanhos - stats.totalInvestido;

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          success: true,
          historico: historicoFormatado,
          stats,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: historicoFormatado.length
          }
        })
      };
    }

    // POST /conferir - Conferir resultados
    if (path === '/conferir' && method === 'POST') {
      const { concurso, numerosSorteados } = JSON.parse(event.body || '{}');

      if (!concurso || !numerosSorteados || !Array.isArray(numerosSorteados)) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: 'Concurso e números sorteados são obrigatórios' })
        };
      }

      if (numerosSorteados.length !== 15) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: 'Deve conter exatamente 15 números sorteados' })
        };
      }

      await db.conferirResultados(concurso, numerosSorteados);
      const historico = await db.getHistorico(user.id);
      
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          success: true,
          message: `Resultados do concurso ${concurso} conferidos com sucesso`,
          concurso,
          numerosSorteados,
          totalConferido: historico.filter(h => h.resultado_concurso === concurso).length
        })
      };
    }

    // DELETE /limpar - Limpar histórico
    if (path === '/limpar' && method === 'DELETE') {
      await db.sql`DELETE FROM historico_apostas WHERE usuario_id = ${user.id}`;
      await db.sql`DELETE FROM jogos WHERE usuario_id = ${user.id}`;

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          success: true,
          message: 'Histórico limpo com sucesso'
        })
      };
    }

    // GET /stats - Estatísticas detalhadas
    if (path === '/stats' && method === 'GET') {
      const historico = await db.getHistorico(user.id);
      
      const stats = {
        totalApostas: historico.length,
        totalJogos: historico.length,
        totalInvestido: historico.reduce((sum, item) => sum + parseFloat(item.valor_aposta || 3), 0),
        totalGanhos: historico.reduce((sum, item) => sum + parseFloat(item.premio || 0), 0)
      };

      const distribuicaoAcertos = {};
      historico.forEach(item => {
        if (item.acertos !== null) {
          distribuicaoAcertos[item.acertos] = (distribuicaoAcertos[item.acertos] || 0) + 1;
        }
      });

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

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          success: true,
          stats
        })
      };
    }

    return {
      statusCode: 404,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Endpoint não encontrado' })
    };

  } catch (error) {
    console.error('Erro na function historico:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Erro interno do servidor' })
    };
  }
};