class JogosService {
  constructor() {
    this.algoritmos = {
      'repetidas': this.estrategiaRepetidas.bind(this),
      'par-impar': this.estrategiaParImpar.bind(this),
      'atrasados': this.estrategiaAtrasados.bind(this),
      'sequencias': this.estrategiaSequencias.bind(this),
      'colunas': this.estrategiaColunas.bind(this)
    };
  }

  // Método principal para gerar jogos
  gerarJogos(algoritmo, quantidade = 10, parametros = {}) {
    if (!this.algoritmos[algoritmo]) {
      throw new Error(`Algoritmo '${algoritmo}' não encontrado`);
    }

    const jogos = [];
    const jogsGerados = new Set(); // Para evitar duplicatas

    let tentativas = 0;
    const maxTentativas = quantidade * 10; // Limite para evitar loop infinito

    while (jogos.length < quantidade && tentativas < maxTentativas) {
      const jogo = this.algoritmos[algoritmo](parametros);
      const jogoStr = jogo.sort((a, b) => a - b).join('-');

      if (!jogsGerados.has(jogoStr)) {
        jogos.push(jogo);
        jogsGerados.add(jogoStr);
      }

      tentativas++;
    }

    if (jogos.length < quantidade) {
      console.warn(`Apenas ${jogos.length} jogos únicos foram gerados de ${quantidade} solicitados`);
    }

    return jogos;
  }

  // Estratégia: Poder das Repetidas
  estrategiaRepetidas(parametros = {}) {
    // Simular números que "repetiram" do último concurso
    const ultimosNumeros = parametros.ultimosNumeros || [2, 5, 9, 13, 18, 21, 24];
    const percentualRepetidas = parametros.percentualRepetidas || 0.6;
    
    return this.generateSingleGame(ultimosNumeros, percentualRepetidas);
  }

  // Estratégia: Equilíbrio Par/Ímpar
  estrategiaParImpar(parametros = {}) {
    const pares = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24];
    const impares = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25];
    
    // Decidir quantidade de pares (7 ou 8)
    const qtdPares = Math.random() > 0.5 ? 7 : 8;
    const qtdImpares = 15 - qtdPares;
    
    const paresEscolhidos = this.getRandomNumbers(pares, qtdPares);
    const imparesEscolhidos = this.getRandomNumbers(impares, qtdImpares);
    
    return [...paresEscolhidos, ...imparesEscolhidos].sort((a, b) => a - b);
  }

  // Estratégia: Números Atrasados
  estrategiaAtrasados(parametros = {}) {
    // Simular números "atrasados" (que não saem há mais tempo)
    const numerosAtrasados = parametros.numerosAtrasados || [1, 7, 11, 14, 17, 19, 23, 25];
    const percentualAtrasados = parametros.percentualAtrasados || 0.7;
    
    return this.generateSingleGame(numerosAtrasados, percentualAtrasados);
  }

  // Estratégia: Sequências Inteligentes
  estrategiaSequencias(parametros = {}) {
    const jogo = [];
    const todosNumeros = Array.from({length: 25}, (_, i) => i + 1);
    
    // Evitar sequências consecutivas longas
    let numerosDisponiveis = [...todosNumeros];
    
    while (jogo.length < 15) {
      const numEscolhido = numerosDisponiveis[Math.floor(Math.random() * numerosDisponiveis.length)];
      jogo.push(numEscolhido);
      
      // Remover o número escolhido e números muito próximos se já temos muitos consecutivos
      numerosDisponiveis = numerosDisponiveis.filter(n => {
        if (n === numEscolhido) return false;
        
        // Se já temos 2+ números consecutivos, evitar adicionar mais na sequência
        const consecutivos = jogo.filter(j => Math.abs(j - n) === 1).length;
        if (consecutivos >= 2 && Math.random() < 0.7) return false;
        
        return true;
      });
      
      if (numerosDisponiveis.length === 0) {
        numerosDisponiveis = todosNumeros.filter(n => !jogo.includes(n));
      }
    }
    
    return jogo.sort((a, b) => a - b);
  }

  // Estratégia: Divisão por Colunas
  estrategiaColunas(parametros = {}) {
    const colunas = {
      col1: [1, 2, 3, 4, 5],
      col2: [6, 7, 8, 9, 10],
      col3: [11, 12, 13, 14, 15],
      col4: [16, 17, 18, 19, 20],
      col5: [21, 22, 23, 24, 25]
    };
    
    const jogo = [];
    const distribuicao = [3, 3, 3, 3, 3]; // Distribuição padrão por coluna
    
    // Pequenas variações na distribuição
    for (let i = 0; i < 3; i++) {
      const origem = Math.floor(Math.random() * 5);
      const destino = Math.floor(Math.random() * 5);
      
      if (origem !== destino && distribuicao[origem] > 2 && distribuicao[destino] < 4) {
        distribuicao[origem]--;
        distribuicao[destino]++;
      }
    }
    
    // Escolher números de cada coluna
    Object.keys(colunas).forEach((col, index) => {
      const numeros = this.getRandomNumbers(colunas[col], distribuicao[index]);
      jogo.push(...numeros);
    });
    
    return jogo.sort((a, b) => a - b);
  }

  // Método auxiliar para gerar jogo único com números preferenciais
  generateSingleGame(numerosPreferenciais = [], percentualPreferencia = 0.3) {
    const todosNumeros = Array.from({length: 25}, (_, i) => i + 1);
    const jogo = [];

    // Adicionar números preferenciais
    const qtdPreferenciais = Math.floor(15 * percentualPreferencia);
    const escolhidosPreferenciais = this.getRandomNumbers(
      numerosPreferenciais, 
      Math.min(qtdPreferenciais, numerosPreferenciais.length)
    );
    jogo.push(...escolhidosPreferenciais);

    // Completar com números aleatórios
    const numerosRestantes = todosNumeros.filter(n => !jogo.includes(n));
    const qtdRestantes = 15 - jogo.length;
    const escolhidosRestantes = this.getRandomNumbers(numerosRestantes, qtdRestantes);
    jogo.push(...escolhidosRestantes);

    return jogo.sort((a, b) => a - b);
  }

  // Método auxiliar para escolher números aleatórios
  getRandomNumbers(array, quantidade) {
    const disponível = [...array];
    const escolhidos = [];

    for (let i = 0; i < quantidade && disponível.length > 0; i++) {
      const indiceAleatorio = Math.floor(Math.random() * disponível.length);
      const numeroEscolhido = disponível.splice(indiceAleatorio, 1)[0];
      escolhidos.push(numeroEscolhido);
    }

    return escolhidos;
  }

  // Validar jogo
  validarJogo(numeros) {
    if (!Array.isArray(numeros)) {
      return { valido: false, erro: 'Jogo deve ser um array' };
    }

    if (numeros.length !== 15) {
      return { valido: false, erro: 'Jogo deve ter exatamente 15 números' };
    }

    const numerosUnicos = new Set(numeros);
    if (numerosUnicos.size !== 15) {
      return { valido: false, erro: 'Jogo não pode ter números repetidos' };
    }

    const numerosValidos = numeros.every(n => Number.isInteger(n) && n >= 1 && n <= 25);
    if (!numerosValidos) {
      return { valido: false, erro: 'Todos os números devem ser inteiros entre 1 e 25' };
    }

    return { valido: true };
  }

  // Análise de um jogo
  analisarJogo(numeros) {
    const validacao = this.validarJogo(numeros);
    if (!validacao.valido) {
      return validacao;
    }

    const pares = numeros.filter(n => n % 2 === 0).length;
    const impares = 15 - pares;
    
    const menores = numeros.filter(n => n <= 12).length; // Primeira metade
    const maiores = 15 - menores;

    const colunas = {
      col1: numeros.filter(n => n <= 5).length,
      col2: numeros.filter(n => n >= 6 && n <= 10).length,
      col3: numeros.filter(n => n >= 11 && n <= 15).length,
      col4: numeros.filter(n => n >= 16 && n <= 20).length,
      col5: numeros.filter(n => n >= 21).length
    };

    return {
      valido: true,
      analise: {
        pares,
        impares,
        menores,
        maiores,
        distribuicaoColunas: colunas,
        soma: numeros.reduce((acc, n) => acc + n, 0),
        amplitude: Math.max(...numeros) - Math.min(...numeros)
      }
    };
  }
}

module.exports = JogosService;