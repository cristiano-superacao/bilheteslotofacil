const Database = require('../../server/database');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept, Authorization, Cache-Control',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT, DELETE',
  'Content-Type': 'application/json'
};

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
    
    const path = event.path.replace('/.netlify/functions/api/estrategias', '');
    const method = event.httpMethod;

    // GET / - Listar estratégias
    if (path === '' && method === 'GET') {
      const estrategias = await db.getEstrategias();
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          success: true,
          estrategias
        })
      };
    }

    // GET /insights - Insights e recomendações
    if (path === '/insights' && method === 'GET') {
      const [melhorEstrategia] = await db.sql`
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

      const padroesPorEstrategia = await db.sql`
        SELECT 
          e.nome as estrategia,
          UNNEST(j.numeros) as numero,
          COUNT(*) as frequencia
        FROM estrategias e
        JOIN jogos j ON e.id = j.estrategia_id
        GROUP BY e.nome, numero
        ORDER BY e.nome, frequencia DESC
      `;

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

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          success: true,
          insights
        })
      };
    }

    return {
      statusCode: 404,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Endpoint não encontrado' })
    };

  } catch (error) {
    console.error('Erro na function estrategias:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Erro interno do servidor' })
    };
  }
};