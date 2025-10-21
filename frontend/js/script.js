// LotoFácil Estratégica - Sistema Completo Integrado
class LotoFacilApp {
  constructor() {
    this.historico = JSON.parse(localStorage.getItem('lotofacil_historico') || '[]');
    this.ultimoResultado = JSON.parse(localStorage.getItem('ultimo_resultado') || '{}');
    this.gameResults = null; // Armazena jogos gerados temporariamente
    this.apiBase = 'https://servicebus2.caixa.gov.br/portaldeloterias/api/lotofacil';
    this.valorBilhete = 3.50; // Valor oficial atual do bilhete
    this.init();
  }

  init() {
    console.log('Inicializando LotoFácil App...');
    this.setupEventListeners();
    this.setupDateControls();
    this.updateDisplays();
    this.setupNavigation();

    // Verificar se todas as estratégias estão funcionando
    this.testStrategies();
  }

  testStrategies() {
    const strategies = ['repetidas', 'par-impar', 'atrasados', 'sequencias', 'colunas',
      'frequencia', 'finais', 'mensal', 'tira-cinco', 'bingo'];

    strategies.forEach(strategy => {
      try {
        const jogos = this.generateGamesLocal(strategy, 1);
        if (!jogos || jogos.length === 0 || !jogos[0].numeros || jogos[0].numeros.length !== 15) {
          console.error(`❌ Estratégia '${strategy}' com problema:`, jogos);
        } else {
          console.log(`✅ Estratégia '${strategy}' funcionando`);
        }
      } catch (error) {
        console.error(`❌ Erro na estratégia '${strategy}':`, error);
      }
    });
  }

  setupNavigation() {
    // Navegação suave entre seções
    document.querySelectorAll('nav a').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        const targetId = link.getAttribute('href').replace('#', '');
        const target = document.getElementById(targetId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  setupEventListeners() {
    // Botões de gerar jogos
    document.querySelectorAll('.btn-gerar').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const strategy = btn.dataset.strategy;
        await this.generateGames(strategy, btn);
      });
    });

    // Botões "Saiba mais" das estratégias
    document.querySelectorAll('.btn-info').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const strategyCard = e.target.closest('.strategy-card');
        const strategy = strategyCard?.querySelector('.btn-gerar')?.getAttribute('data-strategy');
        if (strategy) {
          this.showStrategyInfo(strategy);
        }
      });
    });

    // Controles de resultado removidos - usando apenas a terceira coluna

    const buscarOficialBtn = document.getElementById('buscar-oficial');
    if (buscarOficialBtn) {
      buscarOficialBtn.addEventListener('click', () => this.buscarResultadoOficial());
    }

    const autoUpdateBtn = document.getElementById('auto-update');
    if (autoUpdateBtn) {
      autoUpdateBtn.addEventListener('click', () => this.atualizarResultados());
    }

    // Controles de histórico
    const atualizarBtn = document.getElementById('atualizar-resultados');
    if (atualizarBtn) {
      atualizarBtn.addEventListener('click', () => this.atualizarResultados());
    }

    const exportarBtn = document.getElementById('exportar-dados');
    if (exportarBtn) {
      exportarBtn.addEventListener('click', () => this.exportarDados());
    }

    const limparBtn = document.getElementById('limpar-historico');
    if (limparBtn) {
      limparBtn.addEventListener('click', () => this.limparHistorico());
    }

    // Modal - Botões de fechar
    document.querySelectorAll('.modal-close, .btn-close').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal');
        if (modal && modal.id === 'modal-estrategia-info') {
          this.closeStrategyModal();
        } else {
          this.closeModal();
        }
      });
    });

    // Modal - Fechar clicando fora
    const modal = document.getElementById('modal-jogos');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeModal();
        }
      });
    }

    const modalEstrategia = document.getElementById('modal-estrategia-info');
    if (modalEstrategia) {
      modalEstrategia.addEventListener('click', (e) => {
        if (e.target === modalEstrategia) {
          this.closeStrategyModal();
        }
      });
    }

    // Botões do modal
    const modalSalvarHistoricoBtn = document.getElementById('modal-salvar-historico');
    if (modalSalvarHistoricoBtn) {
      modalSalvarHistoricoBtn.addEventListener('click', () => this.salvarNoHistorico());
    }

    const modalExportarJogosBtn = document.getElementById('modal-exportar-jogos');
    if (modalExportarJogosBtn) {
      modalExportarJogosBtn.addEventListener('click', () => this.exportarJogos());
    }

    // Novos botões da seção de jogos gerados
    const copiarJogosBtn = document.getElementById('copiar-jogos');
    if (copiarJogosBtn) {
      copiarJogosBtn.addEventListener('click', () => this.copiarJogos());
    }

    const baixarJogosBtn = document.getElementById('baixar-jogos');
    if (baixarJogosBtn) {
      baixarJogosBtn.addEventListener('click', () => this.baixarJogos());
    }

    const gerarPdfBtn = document.getElementById('gerar-pdf');
    if (gerarPdfBtn) {
      gerarPdfBtn.addEventListener('click', () => this.gerarPDF());
    }

    const salvarNoHistoricoBtn = document.getElementById('salvar-no-historico');
    if (salvarNoHistoricoBtn) {
      salvarNoHistoricoBtn.addEventListener('click', () => this.salvarNoHistorico());
    }
  }

  setupDateControls() {
    // Campo data-concurso foi removido - usando apenas terceira coluna

    // Carregar informações de premiação do último concurso
    this.atualizarInformacoesPremiacaoOficial();
  }

  atualizarInformacoesPremiacaoOficial() {
    // Dados oficiais do concurso 3517 (20/10/2025) do site da Caixa
    const dadosOficiais = {
      concurso: 3517,
      data: '20/10/2025',
      premiacao: {
        15: { ganhadores: 0, valor: 'Acumulou!' },
        14: { ganhadores: 232, valor: 'R$ 2.112,02' },
        13: { ganhadores: 7347, valor: 'R$ 35,00' },
        12: { ganhadores: 84244, valor: 'R$ 14,00' },
        11: { ganhadores: 463652, valor: 'R$ 7,00' }
      },
      arrecadacao: 'R$ 19.299.577,50',
      estimativaProximo: 'R$ 5.000.000,00'
    };

    // Construir HTML com duas colunas
    const premiacaoHtml = `
      <div class="premiacao-info">
        <h3>🏆 Premiação do Concurso ${dadosOficiais.concurso}</h3>
        <div class="premiacao-container">
          <div class="premiacao-coluna">
            <h4>📊 Resultados dos Prêmios</h4>
            <div class="premiacao-grid">
              <div class="premio-item">
                <div class="premio-faixa">15 acertos</div>
                <div class="premio-ganhadores">Não houve acertador</div>
                <div class="premio-valor">Acumulou!</div>
              </div>
              <div class="premio-item">
                <div class="premio-faixa">14 acertos</div>
                <div class="premio-ganhadores">232 ganhadores</div>
                <div class="premio-valor">R$ 2.112,02</div>
              </div>
              <div class="premio-item">
                <div class="premio-faixa">13 acertos</div>
                <div class="premio-ganhadores">7.347 ganhadores</div>
                <div class="premio-valor">R$ 35,00</div>
              </div>
            </div>
          </div>
          <div class="premiacao-coluna">
            <h4>💰 Valores e Distribuição</h4>
            <div class="premiacao-grid">
              <div class="premio-item">
                <div class="premio-faixa">12 acertos</div>
                <div class="premio-ganhadores">84.244 ganhadores</div>
                <div class="premio-valor">R$ 14,00</div>
              </div>
              <div class="premio-item">
                <div class="premio-faixa">11 acertos</div>
                <div class="premio-ganhadores">463.652 ganhadores</div>
                <div class="premio-valor">R$ 7,00</div>
              </div>
              <div class="premio-item">
                <div class="premio-faixa" style="color: #7B2CBF;">Total Arrecadado</div>
                <div class="premio-ganhadores"></div>
                <div class="premio-valor" style="color: #7B2CBF;">${dadosOficiais.arrecadacao}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="arrecadacao-total">
          💰 Arrecadação Total: ${dadosOficiais.arrecadacao}
        </div>
        <div class="proximo-concurso">
          🎯 Estimativa Próximo Concurso: ${dadosOficiais.estimativaProximo}
        </div>
      </div>
    `;

    // Atualizar o container da premiação
    const container = document.querySelector('.premiacao-info');
    if (container) {
      container.outerHTML = premiacaoHtml;
    } else {
      // Se não existir, inserir após a seção de resultado
      const resultadoSection = document.querySelector('#resultado');
      if (resultadoSection) {
        resultadoSection.insertAdjacentHTML('afterend', premiacaoHtml);
      }
    }
  }

  // ========== GERAÇÃO DE JOGOS ==========  // ========== GERAÇÃO DE JOGOS ==========
  async generateGames(strategy, btn) {
    try {
      // Configurar loading do botão
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = '⏳ Gerando...';
      btn.style.opacity = '0.7';

      this.showLoading();

      // Simular processamento (para feedback visual)
      await new Promise(resolve => setTimeout(resolve, 800));

      const jogos = this.generateGamesLocal(strategy, 10);

      if (!jogos || jogos.length === 0) {
        throw new Error('Erro ao gerar jogos');
      }

      // Salvar jogos temporariamente para ações futuras
      this.gameResults = {
        strategy: strategy,
        estrategiaNome: this.getStrategyName(strategy),
        jogos: jogos,
        data: new Date().toISOString()
      };

      this.showModal(strategy, jogos);

    } catch (error) {
      console.error('Erro ao gerar jogos:', error);
      alert('Erro ao gerar jogos. Tente novamente.');
    } finally {
      this.hideLoading();
      btn.disabled = false;
      btn.textContent = originalText;
      btn.style.opacity = '1';
    }
  }

  generateGamesLocal(strategy, quantidade) {
    const jogos = [];

    for (let i = 0; i < quantidade; i++) {
      const numeros = this.generateGameByStrategy(strategy, i);
      jogos.push({
        id: i + 1,
        numeros: numeros.sort((a, b) => a - b)
      });
    }

    return jogos;
  }

  generateGameByStrategy(strategy, seed) {
    switch (strategy) {
      case 'repetidas':
        return this.estrategiaRepetidas(seed);
      case 'par-impar':
        return this.estrategiaParImpar(seed);
      case 'atrasados':
        return this.estrategiaAtrasados(seed);
      case 'sequencias':
        return this.estrategiaSequencias(seed);
      case 'colunas':
        return this.estrategiaColunas(seed);
      case 'frequencia':
        return this.estrategiaFrequencia(seed);
      case 'finais':
        return this.estrategiaFinais(seed);
      case 'mensal':
        return this.estrategiaMensal(seed);
      case 'tira-cinco':
        return this.estrategiaTiraCinco(seed);
      case 'bingo':
        return this.estrategiaBingo(seed);
      default:
        return this.generateRandomGame();
    }
  }

  estrategiaRepetidas(seed) {
    // Simula números que "repetiram" do último concurso
    const ultimoConcurso = [1, 2, 4, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25];
    return this.mixNumbers(ultimoConcurso, seed, 0.6);
  }

  estrategiaParImpar(seed) {
    const pares = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24];
    const impares = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25];

    const numPares = (seed % 2 === 0) ? 7 : 8;
    const numImpares = 15 - numPares;

    const selectedPares = this.getRandomNumbers(pares, numPares, seed);
    const selectedImpares = this.getRandomNumbers(impares, numImpares, seed + 1);

    return [...selectedPares, ...selectedImpares];
  }

  estrategiaAtrasados(seed) {
    // Números "atrasados" simulados com base em análise estatística
    const atrasados = [8, 12, 14, 16, 19, 6, 10, 18, 3, 21];
    return this.mixNumbers(atrasados, seed, 0.7);
  }

  estrategiaSequencias(seed) {
    // Evita sequências óbvias, prioriza números espaçados
    const preferidos = [1, 3, 6, 8, 11, 13, 16, 18, 20, 23, 25];
    const numeros = [];

    // Adiciona números preferidos primeiro
    const shuffled = this.shuffleArray([...preferidos], seed);
    numeros.push(...shuffled.slice(0, 10));

    // Completa com números restantes evitando sequências
    const disponveis = Array.from({ length: 25 }, (_, i) => i + 1)
      .filter(n => !numeros.includes(n));

    while (numeros.length < 15) {
      const candidato = disponveis[Math.floor((seed + numeros.length) % disponveis.length)];
      if (!this.isSequential(numeros, candidato)) {
        numeros.push(candidato);
        disponveis.splice(disponveis.indexOf(candidato), 1);
      } else {
        // Se forma sequência, pega outro número
        const alternativo = disponveis[(Math.floor((seed + numeros.length * 3) % disponveis.length))];
        if (alternativo) {
          numeros.push(alternativo);
          disponveis.splice(disponveis.indexOf(alternativo), 1);
        }
      }
    }

    return numeros.slice(0, 15).sort((a, b) => a - b);
  }

  isSequential(numeros, novoNumero) {
    // Verifica se o novo número forma sequência de 3+ números consecutivos
    const teste = [...numeros, novoNumero].sort((a, b) => a - b);
    let consecutivos = 1;

    for (let i = 1; i < teste.length; i++) {
      if (teste[i] === teste[i - 1] + 1) {
        consecutivos++;
        if (consecutivos >= 3) return true;
      } else {
        consecutivos = 1;
      }
    }

    return false;
  }

  estrategiaColunas(seed) {
    const colunas = [
      [1, 2, 3, 4, 5],
      [6, 7, 8, 9, 10],
      [11, 12, 13, 14, 15],
      [16, 17, 18, 19, 20],
      [21, 22, 23, 24, 25]
    ];

    const numeros = [];
    colunas.forEach((coluna, index) => {
      const selected = this.getRandomNumbers(coluna, 3, seed + index);
      numeros.push(...selected);
    });

    return numeros;
  }

  estrategiaFrequencia(seed) {
    const quentes = [1, 2, 4, 5, 13, 20, 23, 25];
    const frios = [8, 12, 14, 16, 19];
    const neutros = [3, 6, 7, 9, 10, 11, 15, 17, 18, 21, 22, 24];

    const numeros = [];

    // 50% quentes
    numeros.push(...this.getRandomNumbers(quentes, 7, seed));

    // 30% frios
    numeros.push(...this.getRandomNumbers(frios, 4, seed + 1));

    // 20% neutros
    numeros.push(...this.getRandomNumbers(neutros, 4, seed + 2));

    return numeros;
  }

  estrategiaFinais(seed) {
    const numeros = [];
    const finaisUsados = new Set();

    while (numeros.length < 15) {
      const num = ((seed * 11 + numeros.length * 7) % 25) + 1;
      const final = num % 10;

      if (!numeros.includes(num) && (!finaisUsados.has(final) || finaisUsados.size >= 9)) {
        numeros.push(num);
        finaisUsados.add(final);
      }
    }

    return numeros;
  }

  estrategiaMensal(seed) {
    const mensais = [2, 4, 6, 7, 9, 11, 13, 15, 17, 18, 20, 22, 24, 25];
    return this.mixNumbers(mensais, seed, 0.8);
  }

  estrategiaTiraCinco(seed) {
    const menosSorteados = [8, 12, 14, 16, 19];
    const disponveis = Array.from({ length: 25 }, (_, i) => i + 1)
      .filter(n => !menosSorteados.includes(n));

    return this.getRandomNumbers(disponveis, 15, seed);
  }

  estrategiaBingo(seed) {
    const padroes = [
      [1, 2, 4, 5, 7, 9, 11, 13, 15, 17, 19, 20, 22, 24, 25],
      [1, 3, 5, 6, 8, 10, 12, 14, 16, 18, 20, 21, 23, 25, 2],
      [2, 4, 6, 7, 9, 11, 13, 15, 16, 18, 19, 21, 23, 24, 1]
    ];

    return padroes[seed % padroes.length];
  }

  generateRandomGame() {
    return this.getRandomNumbers(Array.from({ length: 25 }, (_, i) => i + 1), 15);
  }

  mixNumbers(preferredNumbers, seed, preference) {
    const numeros = [];
    const allNumbers = Array.from({ length: 25 }, (_, i) => i + 1);

    // Adicionar números preferenciais
    const prefCount = Math.floor(15 * preference);
    const selectedPref = this.getRandomNumbers(preferredNumbers, Math.min(prefCount, preferredNumbers.length), seed);
    numeros.push(...selectedPref);

    // Completar com outros números
    const remaining = allNumbers.filter(n => !numeros.includes(n));
    const needed = 15 - numeros.length;
    numeros.push(...this.getRandomNumbers(remaining, needed, seed + 1));

    return numeros;
  }

  getRandomNumbers(array, count, seed = Math.random() * 1000) {
    const shuffled = [...array];
    let random = seed;

    // Simple LCG for deterministic randomness
    for (let i = shuffled.length - 1; i > 0; i--) {
      random = (random * 9301 + 49297) % 233280;
      const j = Math.floor((random / 233280) * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled.slice(0, Math.min(count, array.length));
  }

  shuffleArray(array, seed) {
    const shuffled = [...array];
    let random = seed;

    for (let i = shuffled.length - 1; i > 0; i--) {
      random = (random * 9301 + 49297) % 233280;
      const j = Math.floor((random / 233280) * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled;
  }

  getStrategyName(strategy) {
    const names = {
      'repetidas': 'Poder das Repetidas',
      'par-impar': 'Equilíbrio Par/Ímpar',
      'atrasados': 'Números Atrasados',
      'sequencias': 'Sequências Inteligentes',
      'colunas': 'Divisão por Colunas',
      'frequencia': 'Frequência Histórica',
      'finais': 'Matemática dos Finais',
      'mensal': 'Frequência Mensal',
      'tira-cinco': 'Análise do Tira Cinco',
      'bingo': 'Bingo da Caixa'
    };
    return names[strategy] || strategy;
  }

  // ========== MODAL ==========
  showModal(strategy, jogos) {
    // Atualizar nova seção de jogos gerados
    this.showJogosGerados(strategy, jogos);
  }

  showJogosGerados(strategy, jogos) {
    const section = document.getElementById('jogos-gerados');
    const estrategiaNome = document.getElementById('estrategia-nome');
    const quantidadeJogos = document.getElementById('quantidade-jogos');
    const investimentoTotal = document.getElementById('investimento-total');
    const jogosGrid = document.getElementById('jogos-grid');

    if (!section || !estrategiaNome || !quantidadeJogos || !investimentoTotal || !jogosGrid) return;

    // Atualizar informações
    estrategiaNome.textContent = this.getStrategyName(strategy);
    quantidadeJogos.textContent = jogos.length;
    investimentoTotal.textContent = `R$ ${(jogos.length * this.valorBilhete).toFixed(2)}`;

    // Renderizar jogos
    jogosGrid.innerHTML = jogos.map((jogo, index) => `
      <div class="jogo-card">
        <div class="jogo-header">
          <span class="jogo-numero-titulo">Jogo ${String(index + 1).padStart(2, '0')}</span>
        </div>
        <div class="jogo-numeros">
          ${jogo.numeros.map(num => `
            <span class="numero-ball">${String(num).padStart(2, '0')}</span>
          `).join('')}
        </div>
      </div>
    `).join('');

    // Mostrar seção e rolar até ela
    section.style.display = 'block';
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  closeModal() {
    const modal = document.getElementById('modal-jogos');
    if (modal) {
      modal.style.display = 'none';
      document.body.style.overflow = '';
    }
  }

  showStrategyInfo(strategy) {
    const modal = document.getElementById('modal-estrategia-info');
    const title = document.getElementById('estrategia-info-title');
    const body = document.getElementById('estrategia-info-body');

    if (!modal || !title || !body) return;

    const strategyInfo = this.getStrategyInfo(strategy);

    title.textContent = `${strategyInfo.nome}`;
    body.innerHTML = `
      <div class="strategy-info-content">
        <h3>Como funciona:</h3>
        <p>${strategyInfo.descricao}</p>

        <h3>Características:</h3>
        <ul>
          ${strategyInfo.caracteristicas.map(item => `<li>${item}</li>`).join('')}
        </ul>

        <h3>Recomendações:</h3>
        <p>${strategyInfo.recomendacoes}</p>

        <div class="strategy-stats">
          <div class="stat-item">
            <span class="stat-label">Números por jogo:</span>
            <span class="stat-value">${strategyInfo.numerosJogo}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Quantidade de jogos:</span>
            <span class="stat-value">${strategyInfo.quantidadeJogos}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Investimento:</span>
            <span class="stat-value">R$ ${strategyInfo.investimento}</span>
          </div>
        </div>
      </div>
    `;

    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
  }

  closeStrategyModal() {
    const modal = document.getElementById('modal-estrategia-info');
    if (modal) {
      modal.style.display = 'none';
      document.body.style.overflow = '';
    }
  }

  getStrategyInfo(strategy) {
    const strategiesInfo = {
      'diagonal': {
        nome: 'Estratégia Diagonal',
        descricao: 'Seleciona números formando diagonais no cartão da Lotofácil, baseado em padrões visuais e estatísticos que podem aumentar as chances de acerto.',
        caracteristicas: [
          'Números dispostos em diagonal no cartão',
          'Cobertura equilibrada do cartão',
          'Padrão visual organizado',
          'Baseado em análise geométrica'
        ],
        recomendacoes: 'Ideal para jogadores que preferem uma abordagem visual e organizada na seleção dos números.',
        numerosJogo: '15 números',
        quantidadeJogos: '3 jogos',
        investimento: '7,50'
      },
      'pares-impares': {
        nome: 'Estratégia Pares e Ímpares',
        descricao: 'Equilibra a quantidade de números pares e ímpares com base na análise estatística dos sorteios anteriores da Lotofácil.',
        caracteristicas: [
          'Balanceamento entre pares e ímpares',
          'Baseado em estatísticas históricas',
          'Distribuição matemática otimizada',
          'Reduz combinações pouco prováveis'
        ],
        recomendacoes: 'Excelente para quem busca uma abordagem estatística e equilibrada.',
        numerosJogo: '15 números',
        quantidadeJogos: '4 jogos',
        investimento: '10,00'
      },
      'sequencial': {
        nome: 'Estratégia Sequencial',
        descricao: 'Utiliza sequências numéricas com base em padrões identificados nos sorteios históricos da Lotofácil.',
        caracteristicas: [
          'Números em sequência lógica',
          'Padrões baseados no histórico',
          'Cobertura sistemática',
          'Estratégia de progressão numérica'
        ],
        recomendacoes: 'Recomendada para jogadores que acreditam em padrões sequenciais.',
        numerosJogo: '15 números',
        quantidadeJogos: '3 jogos',
        investimento: '7,50'
      },
      'fibonacci': {
        nome: 'Estratégia Fibonacci',
        descricao: 'Aplica a famosa sequência de Fibonacci na seleção de números, utilizando esta progressão matemática natural.',
        caracteristicas: [
          'Baseada na sequência de Fibonacci',
          'Progressão matemática natural',
          'Números harmonicamente distribuídos',
          'Estratégia com base científica'
        ],
        recomendacoes: 'Perfeita para quem aprecia matemática e padrões naturais.',
        numerosJogo: '15 números',
        quantidadeJogos: '2 jogos',
        investimento: '5,00'
      },
      'quentes-frias': {
        nome: 'Estratégia Quentes e Frias',
        descricao: 'Combina números mais sorteados (quentes) com números menos sorteados (frias) baseado na análise dos últimos concursos.',
        caracteristicas: [
          'Números frequentes (quentes)',
          'Números raros (frias)',
          'Análise de frequência recente',
          'Estratégia de compensação'
        ],
        recomendacoes: 'Ideal para quem quer equilibrar números frequentes com os que estão "devendo".',
        numerosJogo: '15 números',
        quantidadeJogos: '5 jogos',
        investimento: '12,50'
      },
      'cantos': {
        nome: 'Estratégia dos Cantos',
        descricao: 'Foca nos números das extremidades e cantos do cartão da Lotofácil, seguindo padrões de distribuição espacial.',
        caracteristicas: [
          'Números das extremidades',
          'Cobertura dos cantos do cartão',
          'Distribuição espacial estratégica',
          'Padrão de bordas'
        ],
        recomendacoes: 'Recomendada para quem prefere focar nas extremidades do cartão.',
        numerosJogo: '15 números',
        quantidadeJogos: '3 jogos',
        investimento: '7,50'
      },
      'cruz': {
        nome: 'Estratégia da Cruz',
        descricao: 'Seleciona números formando uma cruz no cartão, criando um padrão visual distintivo com boa cobertura.',
        caracteristicas: [
          'Números em formato de cruz',
          'Padrão visual claro',
          'Cobertura central e extremidades',
          'Distribuição equilibrada'
        ],
        recomendacoes: 'Excelente para jogadores que preferem padrões visuais bem definidos.',
        numerosJogo: '15 números',
        quantidadeJogos: '3 jogos',
        investimento: '7,50'
      },
      'estatistica': {
        nome: 'Estratégia Estatística',
        descricao: 'Utiliza análise estatística avançada dos sorteios históricos para selecionar as combinações mais promissoras.',
        caracteristicas: [
          'Análise estatística completa',
          'Baseada em dados históricos',
          'Probabilidades calculadas',
          'Estratégia científica'
        ],
        recomendacoes: 'Perfeita para quem confia em dados e análises estatísticas.',
        numerosJogo: '15 números',
        quantidadeJogos: '6 jogos',
        investimento: '15,00'
      },
      'grupos': {
        nome: 'Estratégia por Grupos',
        descricao: 'Divide os números em grupos estratégicos e seleciona proporcionalmente de cada grupo para otimizar as chances.',
        caracteristicas: [
          'Divisão em grupos numéricos',
          'Seleção proporcional',
          'Cobertura otimizada',
          'Estratégia de distribuição'
        ],
        recomendacoes: 'Ideal para quem busca uma cobertura sistemática e organizada.',
        numerosJogo: '15 números',
        quantidadeJogos: '4 jogos',
        investimento: '10,00'
      },
      'aleatorio': {
        nome: 'Estratégia Aleatória Inteligente',
        descricao: 'Gera combinações aleatórias mas com filtros inteligentes para evitar padrões pouco prováveis.',
        caracteristicas: [
          'Seleção aleatória filtrada',
          'Evita padrões improváveis',
          'Máxima aleatoriedade',
          'Filtros inteligentes'
        ],
        recomendacoes: 'Recomendada para quem prefere a sorte pura com um toque de inteligência.',
        numerosJogo: '15 números',
        quantidadeJogos: '5 jogos',
        investimento: '12,50'
      }
    };

    return strategiesInfo[strategy] || {
      nome: 'Estratégia Personalizada',
      descricao: 'Estratégia personalizada baseada em algoritmos avançados.',
      caracteristicas: ['Algoritmo personalizado'],
      recomendacoes: 'Estratégia única desenvolvida especialmente.',
      numerosJogo: '15 números',
      quantidadeJogos: '3 jogos',
      investimento: '7,50'
    };
  }

  // ========== HISTÓRICO ==========
  salvarNoHistorico() {
    if (!this.gameResults) {
      alert('Nenhum jogo para salvar.');
      return;
    }

    const novoItem = {
      id: Date.now(),
      data: this.gameResults.data,
      estrategia: {
        nome: this.gameResults.estrategiaNome,
        algoritmo: this.gameResults.estrategia
      },
      jogos: this.gameResults.jogos.map(jogo => ({
        ...jogo,
        acertos: null,
        premio: 0
      })),
      investimento: this.gameResults.investimento,
      status: 'pendente',
      totalGanhos: 0
    };

    this.historico.unshift(novoItem);
    this.saveHistoricoLocal();
    this.updateDisplays();
    this.closeModal();

    alert(`${novoItem.jogos.length} jogos salvos no histórico! Investimento: R$ ${novoItem.investimento.toFixed(2)}`);
  }

  exportarJogos() {
    if (!this.gameResults) return;

    const header = `${this.gameResults.estrategiaNome}\nData: ${new Date(this.gameResults.data).toLocaleDateString('pt-BR')}\nInvestimento: R$ ${this.gameResults.investimento.toFixed(2)}\n\n`;

    const jogosText = this.gameResults.jogos.map((jogo, index) => {
      return `Jogo ${String(index + 1).padStart(2, '0')}: ${jogo.numeros.map(n => String(n).padStart(2, '0')).join('-')}`;
    }).join('\n');

    const content = header + jogosText;
    const filename = `lotofacil_${this.gameResults.estrategia}_${this.gameResults.data}.txt`;

    this.downloadTextFile(content, filename);
  }

  // ========== RESULTADO OFICIAL ==========
  salvarResultado() {
    const concurso = document.getElementById('concurso')?.value;
    const data = document.getElementById('data-concurso')?.value;
    const dezenas = document.getElementById('dezenas-sorteadas')?.value;

    if (!concurso || !data || !dezenas) {
      alert('Preencha todos os campos do resultado.');
      return;
    }

    const numerosArray = dezenas.split(',').map(n => parseInt(n.trim())).filter(n => n >= 1 && n <= 25);

    if (numerosArray.length !== 15) {
      alert('Informe exatamente 15 números válidos (1-25) separados por vírgula.');
      return;
    }

    this.ultimoResultado = {
      concurso: parseInt(concurso),
      data,
      numeros: numerosArray.sort((a, b) => a - b)
    };

    localStorage.setItem('ultimo_resultado', JSON.stringify(this.ultimoResultado));

    // Atualizar números de referência na tela
    this.updateNumerosReferencia(numerosArray);

    alert('Resultado salvo com sucesso! Agora você pode atualizar os resultados das apostas.');
  }

  async buscarResultadoOficial() {
    try {
      this.showLoading();

      // Verificar se há número de concurso específico
      const concursoInput = document.getElementById('concurso')?.value;

      let resultado;
      if (concursoInput && parseInt(concursoInput) > 0) {
        // Buscar concurso específico
        resultado = await this.buscarConcurso(parseInt(concursoInput));
      } else {
        // Buscar último concurso
        resultado = await this.buscarUltimoConcurso();
      }

      if (resultado && resultado.numeros) {
        // Atualizar campos na interface
        document.getElementById('concurso').value = resultado.numero;
        document.getElementById('data-concurso').value = resultado.data;
        document.getElementById('dezenas-sorteadas').value = resultado.numeros.map(n => String(n).padStart(2, '0')).join(',');

        // Salvar resultado
        this.ultimoResultado = resultado;
        localStorage.setItem('ultimo_resultado', JSON.stringify(resultado));

        // Atualizar displays
        this.updateNumerosReferencia(resultado.numeros);
        this.atualizarStatusAPI('Conectado - Dados Oficiais');

        // Mostrar informações do resultado
        const info = [
          `Concurso: ${resultado.numero}`,
          `Data: ${resultado.data}`,
          `Números: ${resultado.numeros.map(n => String(n).padStart(2, '0')).join(', ')}`,
          resultado.acumulou ? '🎲 ACUMULOU!' : '🎉 Teve ganhador!',
          `Próximo prêmio: R$ ${resultado.valorEstimadoProximo?.toLocaleString('pt-BR')}`
        ];

        alert('✅ Resultado oficial carregado!\n\n' + info.join('\n'));

        // Verificar automaticamente jogos pendentes
        await this.verificarJogosPendentes();
      } else {
        throw new Error('Dados não encontrados');
      }
    } catch (error) {
      console.error('Erro ao buscar resultado oficial:', error);
      this.atualizarStatusAPI('Erro na conexão');
      alert('❌ Erro ao buscar resultado oficial.\nVerifique o número do concurso ou use o método manual.');
    } finally {
      this.hideLoading();
    }
  }

  atualizarStatusAPI(status) {
    const statusElement = document.getElementById('api-status');
    if (statusElement) {
      statusElement.textContent = status;
      statusElement.className = status.includes('Erro') || status.includes('não encontrado') ? 'status-erro' : 'status-ok';
    }
  }

  updateNumerosReferencia(numeros) {
    const container = document.getElementById('numeros-referencia');
    if (container && numeros) {
      container.innerHTML = numeros.slice(0, 9).map(num =>
        `<span class="numero">${String(num).padStart(2, '0')}</span>`
      ).join('');
    }
  }

  // ========== CONFERÊNCIA ==========
  async atualizarResultados() {
    try {
      // Tentar buscar da API oficial primeiro
      const resultado = await this.atualizarResultadosOficiais();

      if (resultado && resultado.numeros) {
        let apostasAtualizadas = 0;
        let totalGanhos = 0;

        this.historico.forEach(item => {
          if (item.status === 'pendente') {
            item.totalGanhos = 0;

            item.jogos.forEach(jogo => {
              const acertos = jogo.numeros.filter(num => resultado.numeros.includes(num)).length;
              jogo.acertos = acertos;
              jogo.premio = this.calcularPremio(acertos, resultado.premios);
              item.totalGanhos += jogo.premio;
            });

            item.status = 'conferido';
            item.resultadoConferido = resultado;
            item.dataConferencia = new Date().toISOString().split('T')[0];
            item.lucro = item.totalGanhos - item.investimento;
            totalGanhos += item.totalGanhos;
            apostasAtualizadas++;
          }
        });

        if (apostasAtualizadas > 0) {
          this.saveHistoricoLocal();
          this.updateDisplays();
          alert(`${apostasAtualizadas} apostas conferidas com resultado oficial!\nTotal de ganhos: R$ ${totalGanhos.toFixed(2)}`);
        } else {
          alert('Nenhuma aposta pendente para conferir.');
        }
      }
    } catch (error) {
      // Fallback para método manual se API falhar
      console.error('Erro na API, usando método manual:', error);
      this.atualizarResultadosManual();
    }
  }

  atualizarResultadosManual() {
    if (!this.ultimoResultado.numeros) {
      alert('Configure primeiro o último resultado oficial na seção "Último Resultado".');
      return;
    }

    let apostasAtualizadas = 0;
    let totalGanhos = 0;

    this.historico.forEach(item => {
      if (item.status === 'pendente') {
        item.totalGanhos = 0;

        item.jogos.forEach(jogo => {
          const acertos = jogo.numeros.filter(num => this.ultimoResultado.numeros.includes(num)).length;
          jogo.acertos = acertos;
          jogo.premio = this.calcularPremio(acertos);
          item.totalGanhos += jogo.premio;
        });

        item.status = 'conferido';
        item.lucro = item.totalGanhos - item.investimento;
        totalGanhos += item.totalGanhos;
        apostasAtualizadas++;
      }
    });

    if (apostasAtualizadas > 0) {
      this.saveHistoricoLocal();
      this.updateDisplays();
      alert(`${apostasAtualizadas} apostas conferidas!\nTotal de ganhos: R$ ${totalGanhos.toFixed(2)}`);
    } else {
      alert('Nenhuma aposta pendente para conferir.');
    }
  }

  calcularPremio(acertos, premiosOficiais = null) {
    // Se temos prêmios oficiais da API, usar os valores reais
    if (premiosOficiais) {
      switch (acertos) {
        case 15: return premiosOficiais.faixa15?.valor || 0;
        case 14: return premiosOficiais.faixa14?.valor || 0;
        case 13: return premiosOficiais.faixa13?.valor || 35.00;
        case 12: return premiosOficiais.faixa12?.valor || 14.00;
        case 11: return premiosOficiais.faixa11?.valor || 7.00;
        default: return 0;
      }
    }

    // Valores fixos oficiais como fallback
    const premiosFixos = {
      11: 7.00,   // Valor fixo oficial
      12: 14.00,  // Valor fixo oficial
      13: 35.00,  // Valor fixo oficial
      14: 1500.00, // Valor aproximado (varia por concurso)
      15: 1500000.00 // Valor aproximado (varia por concurso)
    };
    return premiosFixos[acertos] || 0;
  }

  // ========== DISPLAYS E ATUALIZAÇÕES ==========
  updateDisplays() {
    this.updateStatsResumo();
    this.updateHistoricoTable();
    this.updatePerformanceStats();
  }

  updateStatsResumo() {
    const totalApostas = this.historico.length;
    const totalInvestido = this.historico.reduce((sum, item) => sum + (item.investimento || 0), 0);
    const totalGanhos = this.historico.reduce((sum, item) => sum + (item.totalGanhos || 0), 0);
    const saldoGeral = totalGanhos - totalInvestido;

    this.updateElementText('total-apostas', totalApostas.toString());
    this.updateElementText('total-investido', `R$ ${totalInvestido.toFixed(2)}`);
    this.updateElementText('total-ganhos', `R$ ${totalGanhos.toFixed(2)}`);
    this.updateElementText('saldo-geral', `R$ ${saldoGeral.toFixed(2)}`);

    // Colorir saldo (verde se positivo, vermelho se negativo)
    const saldoEl = document.getElementById('saldo-geral');
    if (saldoEl) {
      saldoEl.style.color = saldoGeral >= 0 ? '#10b981' : '#ef4444';
    }
  }

  updateHistoricoTable() {
    const container = document.getElementById('historico-content');
    if (!container) return;

    if (this.historico.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>Nenhuma aposta no histórico ainda.</p>
          <p>Gere alguns jogos e salve-os no histórico para acompanhar seus resultados!</p>
        </div>
      `;
      return;
    }

    const html = `
      <div class="historico-grid">
        ${this.historico.map((item, index) => `
          <div class="historico-item">
            <div class="historico-header">
              <strong>${item.estrategia.nome}</strong>
              <span class="historico-data">${new Date(item.data).toLocaleDateString('pt-BR')}</span>
              <span class="status ${item.status}">${item.status.toUpperCase()}</span>
            </div>
            <div class="historico-details">
              <div>Jogos: ${item.jogos?.length || 0}</div>
              <div>Investimento: R$ ${(item.investimento || 0).toFixed(2)}</div>
              <div>Ganhos: R$ ${(item.totalGanhos || 0).toFixed(2)}</div>
              ${item.status === 'conferido' ? `
                <div>Melhor resultado: ${Math.max(...(item.jogos?.map(j => j.acertos || 0) || [0]))} acertos</div>
              ` : ''}
            </div>
            <div class="historico-actions">
              <button onclick="app.verDetalhes(${item.id})" class="btn-small">Ver Detalhes</button>
              <button onclick="app.conferirAposta(${item.id})" class="btn-small btn-conferir">🔍 Conferir</button>
              <button onclick="app.removerAposta(${item.id})" class="btn-small btn-danger">Remover</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    container.innerHTML = html;
  }

  updatePerformanceStats() {
    const contadores = { 11: 0, 12: 0, 13: 0, 14: 0, 15: 0 };
    const premios = { 11: 0, 12: 0, 13: 0, 14: 0, 15: 0 };

    this.historico.forEach(item => {
      item.jogos?.forEach(jogo => {
        if (jogo.acertos >= 11) {
          contadores[jogo.acertos]++;
          premios[jogo.acertos] += jogo.premio || 0;
        }
      });
    });

    Object.keys(contadores).forEach(acerto => {
      this.updateElementText(`acertos-${acerto}`, contadores[acerto].toString());
      this.updateElementText(`premio-${acerto}`, `R$ ${premios[acerto].toFixed(2)}`);
    });
  }

  updateElementText(id, text) {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = text;
    }
  }

  // ========== AÇÕES ESPECÍFICAS ==========
  verDetalhes(apostaId) {
    const aposta = this.historico.find(item => item.id === apostaId);
    if (!aposta) return;

    let detalhes = `${aposta.estrategia.nome}\n`;
    detalhes += `Data: ${new Date(aposta.data).toLocaleDateString('pt-BR')}\n`;
    detalhes += `Status: ${aposta.status}\n`;
    detalhes += `Investimento: R$ ${aposta.investimento.toFixed(2)}\n`;
    detalhes += `Ganhos: R$ ${(aposta.totalGanhos || 0).toFixed(2)}\n\n`;

    detalhes += 'JOGOS:\n';
    aposta.jogos.forEach((jogo, index) => {
      detalhes += `Jogo ${String(index + 1).padStart(2, '0')}: ${jogo.numeros.map(n => String(n).padStart(2, '0')).join('-')}`;
      if (jogo.acertos !== null) {
        detalhes += ` (${jogo.acertos} acertos - R$ ${jogo.premio.toFixed(2)})`;
      }
      detalhes += '\n';
    });

    alert(detalhes);
  }

  async conferirAposta(apostaId) {
    const aposta = this.historico.find(item => item.id === apostaId);
    if (!aposta) {
      alert('Aposta não encontrada!');
      return;
    }

    if (aposta.status === 'conferido') {
      alert('Esta aposta já foi conferida!');
      return;
    }

    try {
      this.showLoading();

      // Tentar buscar resultado oficial se temos número do concurso
      let resultado = this.ultimoResultado;
      if (aposta.numeroConcurso) {
        try {
          resultado = await this.buscarConcurso(aposta.numeroConcurso);
        } catch (error) {
          console.log('Usando resultado local');
        }
      }

      if (!resultado.numeros) {
        alert('Configure primeiro o último resultado oficial para conferir esta aposta.');
        return;
      }

      // Conferir aposta
      let totalGanhos = 0;
      aposta.jogos.forEach(jogo => {
        const acertos = jogo.numeros.filter(num => resultado.numeros.includes(num)).length;
        jogo.acertos = acertos;
        jogo.premio = this.calcularPremio(acertos, resultado.premios);
        totalGanhos += jogo.premio;
      });

      aposta.totalGanhos = totalGanhos;
      aposta.lucro = totalGanhos - aposta.investimento;
      aposta.status = 'conferido';
      aposta.resultadoConferido = resultado;
      aposta.dataConferencia = new Date().toISOString().split('T')[0];

      this.saveHistoricoLocal();
      this.updateDisplays();

      const lucroTexto = aposta.lucro >= 0 ?
        `💰 Lucro: R$ ${aposta.lucro.toFixed(2)}` :
        `💸 Prejuízo: R$ ${Math.abs(aposta.lucro).toFixed(2)}`;

      alert(`✅ Aposta conferida!\n\n` +
        `Investimento: R$ ${aposta.investimento.toFixed(2)}\n` +
        `Ganhos: R$ ${totalGanhos.toFixed(2)}\n` +
        lucroTexto);

    } catch (error) {
      console.error('Erro ao conferir aposta:', error);
      alert('Erro ao conferir aposta. Tente novamente.');
    } finally {
      this.hideLoading();
    }
  }

  removerAposta(apostaId) {
    if (confirm('Tem certeza que deseja remover esta aposta do histórico?')) {
      this.historico = this.historico.filter(item => item.id !== apostaId);
      this.saveHistoricoLocal();
      this.updateDisplays();
      alert('Aposta removida do histórico.');
    }
  }

  exportarDados() {
    const dados = {
      historico: this.historico,
      ultimoResultado: this.ultimoResultado,
      exportadoEm: new Date().toISOString(),
      totalApostas: this.historico.length,
      totalInvestido: this.historico.reduce((sum, item) => sum + (item.investimento || 0), 0),
      totalGanhos: this.historico.reduce((sum, item) => sum + (item.totalGanhos || 0), 0)
    };

    const json = JSON.stringify(dados, null, 2);
    this.downloadTextFile(json, `lotofacil_backup_${new Date().toISOString().split('T')[0]}.json`);
  }

  limparHistorico() {
    if (confirm('Tem certeza que deseja limpar todo o histórico? Esta ação não pode ser desfeita.')) {
      this.historico = [];
      this.saveHistoricoLocal();
      this.updateDisplays();
      alert('Histórico limpo com sucesso!');
    }
  }

  // ========== INTEGRAÇÃO API OFICIAL CAIXA ==========
  async buscarUltimoConcurso() {
    try {
      const response = await fetch(`${this.apiBase}`);
      if (!response.ok) throw new Error('Erro na API');

      const resultado = await response.json();
      return this.formatarResultadoAPI(resultado);
    } catch (error) {
      console.error('Erro ao buscar último concurso:', error);
      // Fallback para dados locais se API falhar
      return this.ultimoResultado;
    }
  }

  async buscarConcurso(numero) {
    try {
      const response = await fetch(`${this.apiBase}/${numero}`);
      if (!response.ok) throw new Error('Concurso não encontrado');

      const resultado = await response.json();
      return this.formatarResultadoAPI(resultado);
    } catch (error) {
      console.error(`Erro ao buscar concurso ${numero}:`, error);
      throw error;
    }
  }

  formatarResultadoAPI(dadosAPI) {
    return {
      numero: dadosAPI.numero,
      data: dadosAPI.dataApuracao,
      numeros: dadosAPI.listaDezenas.map(n => parseInt(n)),
      acumulou: dadosAPI.acumulado,
      valorEstimadoProximo: dadosAPI.valorEstimadoProximoConcurso,
      valorAcumulado: dadosAPI.valorAcumuladoProximoConcurso,
      arrecadacao: dadosAPI.valorArrecadado,
      premios: {
        faixa15: {
          ganhadores: dadosAPI.listaRateioPremio[0]?.numeroDeGanhadores || 0,
          valor: dadosAPI.listaRateioPremio[0]?.valorPremio || 0
        },
        faixa14: {
          ganhadores: dadosAPI.listaRateioPremio[1]?.numeroDeGanhadores || 0,
          valor: dadosAPI.listaRateioPremio[1]?.valorPremio || 0
        },
        faixa13: {
          ganhadores: dadosAPI.listaRateioPremio[2]?.numeroDeGanhadores || 0,
          valor: dadosAPI.listaRateioPremio[2]?.valorPremio || 35.00
        },
        faixa12: {
          ganhadores: dadosAPI.listaRateioPremio[3]?.numeroDeGanhadores || 0,
          valor: dadosAPI.listaRateioPremio[3]?.valorPremio || 14.00
        },
        faixa11: {
          ganhadores: dadosAPI.listaRateioPremio[4]?.numeroDeGanhadores || 0,
          valor: dadosAPI.listaRateioPremio[4]?.valorPremio || 7.00
        }
      },
      fonte: 'api_oficial',
      ultimaAtualizacao: new Date().toISOString()
    };
  }

  async atualizarResultadosOficiais() {
    try {
      this.showLoading();

      // Buscar último concurso
      const ultimoConcurso = await this.buscarUltimoConcurso();

      if (ultimoConcurso && ultimoConcurso.numero) {
        this.ultimoResultado = ultimoConcurso;
        localStorage.setItem('ultimo_resultado', JSON.stringify(ultimoConcurso));

        // Atualizar display
        this.updateDisplays();

        // Verificar automaticamente jogos pendentes
        await this.verificarJogosPendentes();

        return ultimoConcurso;
      }
    } catch (error) {
      console.error('Erro ao atualizar resultados oficiais:', error);
      throw error;
    } finally {
      this.hideLoading();
    }
  }

  async verificarJogosPendentes() {
    const jogosPendentes = this.historico.filter(jogo => jogo.status === 'pendente');

    for (const jogo of jogosPendentes) {
      try {
        // Se o jogo tem número de concurso, verificar com API
        if (jogo.numeroConcurso) {
          const resultado = await this.buscarConcurso(jogo.numeroConcurso);
          if (resultado && resultado.numeros) {
            await this.conferirJogoComResultado(jogo, resultado);
          }
        }
      } catch (error) {
        console.error(`Erro ao verificar jogo ${jogo.id}:`, error);
      }
    }

    this.saveHistoricoLocal();
    this.updateDisplays();
  }

  async conferirJogoComResultado(jogo, resultado) {
    const numerosResultado = resultado.numeros;
    let totalGanhos = 0;

    for (const bilhete of jogo.jogos) {
      const acertos = bilhete.numeros.filter(num => numerosResultado.includes(num)).length;
      bilhete.acertos = acertos;
      bilhete.premio = this.calcularPremio(acertos, resultado.premios);
      totalGanhos += bilhete.premio;
    }

    jogo.totalGanhos = totalGanhos;
    jogo.lucro = totalGanhos - jogo.investimento;
    jogo.status = 'conferido';
    jogo.resultadoConferido = resultado;
    jogo.dataConferencia = new Date().toISOString().split('T')[0];

    return jogo;
  }

  // ========== FUNÇÕES SEÇÃO JOGOS GERADOS ==========
  copiarJogos() {
    if (!this.gameResults) {
      alert('Nenhum jogo gerado para copiar!');
      return;
    }

    const jogosTexto = this.gameResults.jogos.map((jogo, index) =>
      `Jogo ${String(index + 1).padStart(2, '0')}: ${jogo.numeros.map(n => String(n).padStart(2, '0')).join(' ')}`
    ).join('\n');

    const textoCompleto = `${this.gameResults.estrategiaNome} - ${this.gameResults.jogos.length} Jogos\n` +
      `Data: ${new Date().toLocaleDateString('pt-BR')}\n` +
      `Investimento: R$ ${this.gameResults.investimento.toFixed(2)}\n\n` +
      jogosTexto;

    navigator.clipboard.writeText(textoCompleto).then(() => {
      alert('✅ Jogos copiados para a área de transferência!');
    }).catch(() => {
      // Fallback para navegadores mais antigos
      const textarea = document.createElement('textarea');
      textarea.value = textoCompleto;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      alert('✅ Jogos copiados para a área de transferência!');
    });
  }

  baixarJogos() {
    if (!this.gameResults) {
      alert('Nenhum jogo gerado para salvar!');
      return;
    }

    const jogosTexto = this.gameResults.jogos.map((jogo, index) =>
      `Jogo ${String(index + 1).padStart(2, '0')}: ${jogo.numeros.map(n => String(n).padStart(2, '0')).join(' ')}`
    ).join('\n');

    const conteudo = `LotoFácil Estratégica - ${this.gameResults.estrategiaNome}\n` +
      `Data: ${new Date().toLocaleDateString('pt-BR')}\n` +
      `Quantidade: ${this.gameResults.jogos.length} jogos\n` +
      `Investimento: R$ ${this.gameResults.investimento.toFixed(2)}\n` +
      `\n${jogosTexto}\n\n` +
      `Gerado em: ${new Date().toLocaleString('pt-BR')}`;

    this.downloadTextFile(conteudo, `lotofacil_${this.gameResults.estrategia}_${new Date().toISOString().split('T')[0]}.txt`);
  }

  gerarPDF() {
    if (!this.gameResults) {
      alert('Nenhum jogo gerado para gerar PDF!');
      return;
    }

    // Criar HTML para o PDF
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>LotoFácil - ${this.gameResults.estrategiaNome}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 15px; }
          .info { margin-bottom: 20px; }
          .jogos-container { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
          .jogo { border: 1px solid #ccc; padding: 10px; border-radius: 5px; }
          .numeros { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; }
          .numero { width: 30px; height: 30px; border: 2px solid #333; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🎲 LotoFácil Estratégica</h1>
          <h2>${this.gameResults.estrategiaNome}</h2>
        </div>
        <div class="info">
          <p><strong>Data:</strong> ${new Date().toLocaleDateString('pt-BR')}</p>
          <p><strong>Quantidade:</strong> ${this.gameResults.jogos.length} jogos</p>
          <p><strong>Investimento:</strong> R$ ${this.gameResults.investimento.toFixed(2)}</p>
        </div>
        <div class="jogos-container">
          ${this.gameResults.jogos.map((jogo, index) => `
            <div class="jogo">
              <h4>Jogo ${String(index + 1).padStart(2, '0')}</h4>
              <div class="numeros">
                ${jogo.numeros.map(num => `<div class="numero">${String(num).padStart(2, '0')}</div>`).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </body>
      </html>
    `;

    // Abrir em nova janela para impressão
    const novaJanela = window.open('', '_blank');
    novaJanela.document.write(htmlContent);
    novaJanela.document.close();

    // Aguardar carregamento e imprimir
    setTimeout(() => {
      novaJanela.print();
    }, 500);
  }

  // ========== UTILITÁRIOS ==========
  showLoading() {
    const loading = document.getElementById('loading');
    if (loading) {
      loading.style.display = 'flex';
    }
  }

  hideLoading() {
    const loading = document.getElementById('loading');
    if (loading) {
      loading.style.display = 'none';
    }
  }

  saveHistoricoLocal() {
    try {
      localStorage.setItem('lotofacil_historico', JSON.stringify(this.historico));
    } catch (error) {
      console.error('Erro ao salvar histórico:', error);
    }
  }

  downloadTextFile(content, filename) {
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  }
}

// Tratamento de erros global
window.addEventListener('error', function (e) {
  console.error('Erro capturado:', e.error);
  console.error('Mensagem:', e.message);
  console.error('Arquivo:', e.filename);
  console.error('Linha:', e.lineno);
});

// Inicializar aplicação
document.addEventListener('DOMContentLoaded', () => {
  console.log('Inicializando LotoFácil App...');
  try {
    window.app = new LotoFacilApp();
    console.log('App inicializada com sucesso!');

    // Configurar eventos para terceira coluna após inicialização
    setupTerceiraColuna();

    // Listener para resultados salvos
    document.addEventListener('resultadoSalvo', function (event) {
      const resultado = event.detail;
      console.log('Resultado salvo detectado:', resultado);

      // Aqui podem ser adicionadas outras integrações futuras
      // como atualização automática de análises, etc.
    });
  } catch (error) {
    console.error('Erro ao inicializar app:', error);
  }
});

// Configurar terceira coluna - Informações do Concurso
function setupTerceiraColuna() {
  // Configurar data padrão como hoje, mas permitir edição
  const dataInput = document.getElementById('data-concurso-edit');
  if (dataInput && !dataInput.value) {
    const hoje = new Date().toISOString().split('T')[0];
    dataInput.value = hoje;
  }

  // Atualizar números visuais quando o input muda
  const numerosInput = document.getElementById('numeros-edit');
  const numerosDisplay = document.getElementById('numeros-display');

  if (numerosInput && numerosDisplay) {
    numerosInput.addEventListener('input', function () {
      const numeros = this.value.split(',').map(n => n.trim().padStart(2, '0'));
      numerosDisplay.innerHTML = '';

      numeros.forEach(num => {
        if (num && num.match(/^\d{2}$/)) {
          const ball = document.createElement('div');
          ball.className = 'numero-mini';
          ball.textContent = num;
          numerosDisplay.appendChild(ball);
        }
      });
    });
  }
}

// Função para salvar resultado do concurso
function salvarResultadoConcurso() {
  const concurso = document.getElementById('concurso-edit').value;
  const data = document.getElementById('data-concurso-edit').value;
  const numeros = document.getElementById('numeros-edit').value;

  if (!concurso || !data || !numeros) {
    alert('⚠️ Preencha todos os campos antes de salvar!');
    return;
  }

  // Validar se são exatamente 15 números
  const numerosArray = numeros.split(',').map(n => n.trim());
  if (numerosArray.length !== 15) {
    alert('⚠️ Digite exatamente 15 números separados por vírgula!');
    return;
  }

  // Validar se todos os números estão entre 1 e 25
  const numerosValidos = numerosArray.every(num => {
    const n = parseInt(num);
    return n >= 1 && n <= 25;
  });

  if (!numerosValidos) {
    alert('⚠️ Todos os números devem estar entre 01 e 25!');
    return;
  }

  // Salvar no localStorage
  const resultadoData = {
    concurso: concurso,
    data: data,
    numeros: numerosArray.map(n => n.padStart(2, '0')),
    timestamp: new Date().toISOString()
  };

  localStorage.setItem(`lotofacil_resultado_${concurso}`, JSON.stringify(resultadoData));

  // Campos do formulário principal foram removidos - usando apenas terceira coluna

  // Atualizar título da premiação
  const tituloPremiacao = document.querySelector('.premiacao-info h3');
  if (tituloPremiacao) {
    tituloPremiacao.textContent = `🏆 Premiação do Concurso ${concurso}`;
  }

  // Disparar evento personalizado para outras partes do sistema
  const eventoSalvo = new CustomEvent('resultadoSalvo', {
    detail: resultadoData
  });
  document.dispatchEvent(eventoSalvo);

  alert(`✅ Resultado do concurso ${concurso} salvo com sucesso!`);
  console.log('Resultado salvo:', resultadoData);
}
