const { neon } = require('@neondatabase/serverless');

class Database {
  constructor() {
    this.connectionString = process.env.DATABASE_URL;
    if (!this.connectionString) {
      throw new Error('DATABASE_URL não configurada nas variáveis de ambiente');
    }
    this.sql = neon(this.connectionString);
  }

  async init() {
    try {
      await this.createTables();
      console.log('✅ Banco de dados inicializado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao inicializar banco:', error);
      throw error;
    }
  }

  async createTables() {
    // Tabela de usuários (futuro)
    await this.sql`
      CREATE TABLE IF NOT EXISTS usuarios (
        id SERIAL PRIMARY KEY,
        ip_address VARCHAR(45),
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Tabela de estratégias
    await this.sql`
      CREATE TABLE IF NOT EXISTS estrategias (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(100) NOT NULL,
        descricao TEXT,
        ativa BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Tabela de jogos gerados
    await this.sql`
      CREATE TABLE IF NOT EXISTS jogos (
        id SERIAL PRIMARY KEY,
        usuario_id INTEGER REFERENCES usuarios(id),
        estrategia_id INTEGER REFERENCES estrategias(id),
        numeros INTEGER[] NOT NULL,
        data_geracao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        investimento DECIMAL(10,2) DEFAULT 3.00
      )
    `;

    // Tabela de histórico/apostas
    await this.sql`
      CREATE TABLE IF NOT EXISTS historico_apostas (
        id SERIAL PRIMARY KEY,
        usuario_id INTEGER REFERENCES usuarios(id),
        jogo_id INTEGER REFERENCES jogos(id),
        data_aposta DATE DEFAULT CURRENT_DATE,
        valor_aposta DECIMAL(10,2) DEFAULT 3.00,
        resultado_concurso INTEGER,
        numeros_sorteados INTEGER[],
        acertos INTEGER,
        premio DECIMAL(10,2) DEFAULT 0.00,
        status VARCHAR(20) DEFAULT 'pendente', -- pendente, conferido, premiado
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Tabela de resultados oficiais da Caixa
    await this.sql`
      CREATE TABLE IF NOT EXISTS resultados_oficiais (
        id SERIAL PRIMARY KEY,
        concurso INTEGER UNIQUE NOT NULL,
        data_sorteio DATE NOT NULL,
        numeros_sorteados INTEGER[] NOT NULL,
        premios JSONB, -- {15: valor, 14: valor, etc}
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Inserir estratégias padrão
    await this.sql`
      INSERT INTO estrategias (nome, descricao) VALUES
      ('Poder das Repetidas', 'Utiliza números que saíram no último concurso. 60% dos concursos repetem ao menos 5 números.'),
      ('Equilíbrio Par/Ímpar', 'Mantém proporção ideal entre pares e ímpares (7-8 ou 8-7). 85% dos sorteios seguem essa distribuição.'),
      ('Números Atrasados', 'Prioriza dezenas que estão há mais tempo sem sair. Princípio da Lei dos Grandes Números.')
      ON CONFLICT DO NOTHING
    `;
  }

  async getUser(ipAddress, userAgent) {
    const [user] = await this.sql`
      SELECT * FROM usuarios WHERE ip_address = ${ipAddress} AND user_agent = ${userAgent}
    `;
    
    if (!user) {
      const [newUser] = await this.sql`
        INSERT INTO usuarios (ip_address, user_agent) 
        VALUES (${ipAddress}, ${userAgent})
        RETURNING *
      `;
      return newUser;
    }
    
    return user;
  }

  async salvarJogo(usuarioId, estrategiaId, numeros, investimento = 3.00) {
    const [jogo] = await this.sql`
      INSERT INTO jogos (usuario_id, estrategia_id, numeros, investimento)
      VALUES (${usuarioId}, ${estrategiaId}, ${numeros}, ${investimento})
      RETURNING *
    `;
    return jogo;
  }

  async salvarAposta(usuarioId, jogoId, valorAposta = 3.00) {
    const [aposta] = await this.sql`
      INSERT INTO historico_apostas (usuario_id, jogo_id, valor_aposta)
      VALUES (${usuarioId}, ${jogoId}, ${valorAposta})
      RETURNING *
    `;
    return aposta;
  }

  async getHistorico(usuarioId, limit = 50) {
    return await this.sql`
      SELECT 
        ha.*,
        j.numeros,
        j.data_geracao,
        e.nome as estrategia_nome
      FROM historico_apostas ha
      JOIN jogos j ON ha.jogo_id = j.id
      JOIN estrategias e ON j.estrategia_id = e.id
      WHERE ha.usuario_id = ${usuarioId}
      ORDER BY ha.created_at DESC
      LIMIT ${limit}
    `;
  }

  async getEstrategias() {
    return await this.sql`
      SELECT * FROM estrategias WHERE ativa = true ORDER BY id
    `;
  }

  async conferirResultados(concurso, numerosSorteados) {
    // Salva o resultado oficial
    await this.sql`
      INSERT INTO resultados_oficiais (concurso, data_sorteio, numeros_sorteados)
      VALUES (${concurso}, CURRENT_DATE, ${numerosSorteados})
      ON CONFLICT (concurso) DO UPDATE SET
        numeros_sorteados = ${numerosSorteados},
        data_sorteio = CURRENT_DATE
    `;

    // Atualiza apostas pendentes
    const apostas = await this.sql`
      SELECT ha.*, j.numeros 
      FROM historico_apostas ha
      JOIN jogos j ON ha.jogo_id = j.id
      WHERE ha.status = 'pendente'
    `;

    for (const aposta of apostas) {
      const acertos = this.contarAcertos(aposta.numeros, numerosSorteados);
      const premio = this.calcularPremio(acertos); // Implementar lógica de prêmios
      
      await this.sql`
        UPDATE historico_apostas 
        SET acertos = ${acertos}, 
            premio = ${premio}, 
            resultado_concurso = ${concurso},
            numeros_sorteados = ${numerosSorteados},
            status = 'conferido'
        WHERE id = ${aposta.id}
      `;
    }
  }

  contarAcertos(numerosJogo, numerosSorteados) {
    return numerosJogo.filter(num => numerosSorteados.includes(num)).length;
  }

  calcularPremio(acertos) {
    // Valores aproximados baseados na tabela da Caixa
    const premios = {
      15: 1500000, // 15 acertos
      14: 1500,    // 14 acertos  
      13: 25,      // 13 acertos
      12: 10,      // 12 acertos
      11: 5        // 11 acertos
    };
    return premios[acertos] || 0;
  }
}

module.exports = Database;