const { neon } = require('@neondatabase/serverless');

class Database {
  constructor() {
    this.connectionString = process.env.DATABASE_URL;
    
    if (!this.connectionString) {
      throw new Error('DATABASE_URL não configurada nas variáveis de ambiente');
    }
    
    this.sql = neon(this.connectionString);
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;
    
    try {
      // Test connection
      await this.sql`SELECT 1 as test`;
      
      // Create tables
      await this.createTables();
      
      // Seed initial data
      await this.seedInitialData();
      
      this.initialized = true;
      console.log('✅ Banco de dados inicializado com sucesso');
      
    } catch (error) {
      console.error('❌ Erro ao inicializar banco:', error);
      throw error;
    }
  }

  async createTables() {
    // Tabela de usuários
    await this.sql`
      CREATE TABLE IF NOT EXISTS usuarios (
        id SERIAL PRIMARY KEY,
        ip_address VARCHAR(45) NOT NULL,
        user_agent TEXT,
        first_access TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_access TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        total_requests INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(ip_address, user_agent)
      )
    `;

    // Tabela de estratégias
    await this.sql`
      CREATE TABLE IF NOT EXISTS estrategias (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(100) NOT NULL UNIQUE,
        descricao TEXT,
        algoritmo TEXT,
        ativa BOOLEAN DEFAULT true,
        total_jogos INTEGER DEFAULT 0,
        total_acertos INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Tabela de jogos gerados
    await this.sql`
      CREATE TABLE IF NOT EXISTS jogos (
        id SERIAL PRIMARY KEY,
        usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
        estrategia_id INTEGER REFERENCES estrategias(id),
        numeros INTEGER[] NOT NULL CHECK (array_length(numeros, 1) = 15),
        data_geracao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        investimento DECIMAL(10,2) DEFAULT 3.00,
        hash_numeros VARCHAR(64), -- Para evitar duplicatas
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Tabela de histórico/apostas
    await this.sql`
      CREATE TABLE IF NOT EXISTS historico_apostas (
        id SERIAL PRIMARY KEY,
        usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
        jogo_id INTEGER REFERENCES jogos(id) ON DELETE CASCADE,
        data_aposta DATE DEFAULT CURRENT_DATE,
        valor_aposta DECIMAL(10,2) DEFAULT 3.00,
        resultado_concurso INTEGER,
        numeros_sorteados INTEGER[],
        acertos INTEGER DEFAULT 0,
        premio DECIMAL(10,2) DEFAULT 0.00,
        status VARCHAR(20) DEFAULT 'pendente', -- pendente, conferido, premiado
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Tabela de resultados oficiais
    await this.sql`
      CREATE TABLE IF NOT EXISTS resultados_oficiais (
        id SERIAL PRIMARY KEY,
        concurso INTEGER UNIQUE NOT NULL,
        data_sorteio DATE NOT NULL,
        numeros_sorteados INTEGER[] NOT NULL CHECK (array_length(numeros_sorteados, 1) = 15),
        premios JSONB, -- Estrutura: {15: {winners: 1, value: 1500000}, ...}
        total_arrecadado DECIMAL(15,2),
        proximo_concurso INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Índices para performance
    await this.sql`CREATE INDEX IF NOT EXISTS idx_usuarios_ip_ua ON usuarios(ip_address, user_agent)`;
    await this.sql`CREATE INDEX IF NOT EXISTS idx_jogos_usuario ON jogos(usuario_id)`;
    await this.sql`CREATE INDEX IF NOT EXISTS idx_historico_usuario ON historico_apostas(usuario_id)`;
    await this.sql`CREATE INDEX IF NOT EXISTS idx_historico_status ON historico_apostas(status)`;
    await this.sql`CREATE INDEX IF NOT EXISTS idx_resultados_concurso ON resultados_oficiais(concurso)`;

    console.log('✅ Tabelas criadas/verificadas');
  }

  async seedInitialData() {
    // Inserir estratégias padrão
    const estrategias = [
      {
        nome: 'Poder das Repetidas',
        descricao: 'Utiliza números que saíram no último concurso. Estatisticamente, 60% dos concursos repetem ao menos 5 números do sorteio anterior.',
        algoritmo: 'repetidas'
      },
      {
        nome: 'Equilíbrio Par/Ímpar',
        descricao: 'Mantém proporção ideal entre pares e ímpares (7-8 ou 8-7). Cerca de 85% dos sorteios seguem essa distribuição.',
        algoritmo: 'par-impar'
      },
      {
        nome: 'Números Atrasados',
        descricao: 'Prioriza dezenas que estão há mais tempo sem sair. Baseia-se no Princípio da Lei dos Grandes Números.',
        algoritmo: 'atrasados'
      },
      {
        nome: 'Sequências Inteligentes',
        descricao: 'Evita sequências lógicas e padrões lineares que raramente saem juntos na Lotofácil.',
        algoritmo: 'sequencias'
      },
      {
        nome: 'Divisão por Colunas',
        descricao: 'Distribui números pelas 5 colunas do volante: (1-5), (6-10), (11-15), (16-20), (21-25).',
        algoritmo: 'colunas'
      }
    ];

    for (const estrategia of estrategias) {
      await this.sql`
        INSERT INTO estrategias (nome, descricao, algoritmo)
        VALUES (${estrategia.nome}, ${estrategia.descricao}, ${estrategia.algoritmo})
        ON CONFLICT (nome) DO UPDATE SET
          descricao = EXCLUDED.descricao,
          algoritmo = EXCLUDED.algoritmo,
          updated_at = CURRENT_TIMESTAMP
      `;
    }

    console.log('✅ Dados iniciais inseridos');
  }

  // Métodos de usuário
  async getOrCreateUser(ipAddress, userAgent) {
    try {
      // Buscar usuário existente
      const [existingUser] = await this.sql`
        SELECT * FROM usuarios 
        WHERE ip_address = ${ipAddress} AND user_agent = ${userAgent}
      `;

      if (existingUser) {
        // Atualizar último acesso e contador
        await this.sql`
          UPDATE usuarios 
          SET last_access = CURRENT_TIMESTAMP, 
              total_requests = total_requests + 1
          WHERE id = ${existingUser.id}
        `;
        return existingUser;
      }

      // Criar novo usuário
      const [newUser] = await this.sql`
        INSERT INTO usuarios (ip_address, user_agent, total_requests)
        VALUES (${ipAddress}, ${userAgent}, 1)
        RETURNING *
      `;

      return newUser;
      
    } catch (error) {
      console.error('Erro ao buscar/criar usuário:', error);
      throw error;
    }
  }

  // Métodos de estratégias
  async getEstrategias() {
    return await this.sql`
      SELECT id, nome, descricao, algoritmo, ativa, total_jogos, total_acertos
      FROM estrategias 
      WHERE ativa = true 
      ORDER BY id
    `;
  }

  async getEstrategiaById(id) {
    const [estrategia] = await this.sql`
      SELECT * FROM estrategias WHERE id = ${id} AND ativa = true
    `;
    return estrategia;
  }

  // Métodos de jogos
  async salvarJogo(usuarioId, estrategiaId, numeros, investimento = 3.00) {
    const numerosHash = this.generateNumbersHash(numeros);
    
    const [jogo] = await this.sql`
      INSERT INTO jogos (usuario_id, estrategia_id, numeros, investimento, hash_numeros)
      VALUES (${usuarioId}, ${estrategiaId}, ${numeros}, ${investimento}, ${numerosHash})
      RETURNING *
    `;

    // Atualizar contador na estratégia
    await this.sql`
      UPDATE estrategias 
      SET total_jogos = total_jogos + 1 
      WHERE id = ${estrategiaId}
    `;

    return jogo;
  }

  // Métodos de histórico
  async salvarAposta(usuarioId, jogoId, valorAposta = 3.00) {
    const [aposta] = await this.sql`
      INSERT INTO historico_apostas (usuario_id, jogo_id, valor_aposta)
      VALUES (${usuarioId}, ${jogoId}, ${valorAposta})
      RETURNING *
    `;
    return aposta;
  }

  async getHistorico(usuarioId, limit = 50, offset = 0) {
    return await this.sql`
      SELECT 
        ha.id,
        ha.data_aposta,
        ha.valor_aposta,
        ha.acertos,
        ha.premio,
        ha.status,
        ha.created_at,
        j.numeros,
        j.data_geracao,
        e.nome as estrategia_nome,
        e.algoritmo as estrategia_algoritmo
      FROM historico_apostas ha
      JOIN jogos j ON ha.jogo_id = j.id
      JOIN estrategias e ON j.estrategia_id = e.id
      WHERE ha.usuario_id = ${usuarioId}
      ORDER BY ha.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
  }

  async getEstatsHistorico(usuarioId) {
    const [stats] = await this.sql`
      SELECT 
        COUNT(*) as total_apostas,
        SUM(valor_aposta) as total_investido,
        SUM(premio) as total_ganhos,
        AVG(acertos) as media_acertos,
        MAX(acertos) as melhor_acerto,
        COUNT(CASE WHEN acertos >= 11 THEN 1 END) as apostas_premiadas
      FROM historico_apostas
      WHERE usuario_id = ${usuarioId}
    `;
    
    return {
      ...stats,
      saldo_geral: (parseFloat(stats.total_ganhos || 0) - parseFloat(stats.total_investido || 0))
    };
  }

  // Métodos de resultados
  async conferirResultados(concurso, numerosSorteados) {
    // Salvar resultado oficial
    await this.sql`
      INSERT INTO resultados_oficiais (concurso, data_sorteio, numeros_sorteados)
      VALUES (${concurso}, CURRENT_DATE, ${numerosSorteados})
      ON CONFLICT (concurso) DO UPDATE SET
        numeros_sorteados = EXCLUDED.numeros_sorteados,
        data_sorteio = EXCLUDED.data_sorteio
    `;

    // Buscar apostas pendentes para conferir
    const apostasPendentes = await this.sql`
      SELECT ha.id, j.numeros 
      FROM historico_apostas ha
      JOIN jogos j ON ha.jogo_id = j.id
      WHERE ha.status = 'pendente'
    `;

    let totalConferidas = 0;

    for (const aposta of apostasPendentes) {
      const acertos = this.contarAcertos(aposta.numeros, numerosSorteados);
      const premio = this.calcularPremio(acertos);
      
      await this.sql`
        UPDATE historico_apostas 
        SET acertos = ${acertos}, 
            premio = ${premio}, 
            resultado_concurso = ${concurso},
            numeros_sorteados = ${numerosSorteados},
            status = 'conferido',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ${aposta.id}
      `;

      totalConferidas++;
    }

    return { totalConferidas, apostasPendentes: apostasPendentes.length };
  }

  // Métodos utilitários
  contarAcertos(numerosJogo, numerosSorteados) {
    return numerosJogo.filter(num => numerosSorteados.includes(num)).length;
  }

  calcularPremio(acertos) {
    // Valores aproximados baseados na tabela da Caixa (podem variar)
    const tabelaPremios = {
      15: 1500000, // 15 acertos
      14: 1500,    // 14 acertos  
      13: 25,      // 13 acertos
      12: 10,      // 12 acertos
      11: 5        // 11 acertos
    };
    return tabelaPremios[acertos] || 0;
  }

  generateNumbersHash(numeros) {
    // Gerar hash simples dos números para evitar duplicatas
    return require('crypto')
      .createHash('md5')
      .update(numeros.sort().join('-'))
      .digest('hex');
  }

  // Limpeza de dados
  async limparHistoricoUsuario(usuarioId) {
    await this.sql`DELETE FROM historico_apostas WHERE usuario_id = ${usuarioId}`;
    await this.sql`DELETE FROM jogos WHERE usuario_id = ${usuarioId}`;
    return true;
  }

  // Health check
  async healthCheck() {
    try {
      const [result] = await this.sql`SELECT NOW() as timestamp, version() as version`;
      return {
        status: 'healthy',
        database: 'connected',
        ...result
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        database: 'disconnected',
        error: error.message
      };
    }
  }
}

module.exports = Database;