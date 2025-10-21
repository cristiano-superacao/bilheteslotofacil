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

    // Controles de resultado
    const salvarResultadoBtn = document.getElementById('salvar-resultado');
    if (salvarResultadoBtn) {
      salvarResultadoBtn.addEventListener('click', () => this.salvarResultado());
    }

    const buscarOficialBtn = document.getElementById('buscar-oficial');
    if (buscarOficialBtn) {
      buscarOficialBtn.addEventListener('click', () => this.buscarResultadoOficial());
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
      btn.addEventListener('click', () => this.closeModal());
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

    // Botões do modal
    const salvarHistoricoBtn = document.getElementById('salvar-historico');
    if (salvarHistoricoBtn) {
      salvarHistoricoBtn.addEventListener('click', () => this.salvarNoHistorico());
    }

    const exportarJogosBtn = document.getElementById('exportar-jogos');
    if (exportarJogosBtn) {
      exportarJogosBtn.addEventListener('click', () => this.exportarJogos());
    }
  }

  setupDateControls() {
    const dataInput = document.getElementById('data-concurso');
    if (dataInput) {
      const hoje = new Date().toISOString().split('T')[0];
      dataInput.value = hoje;
    }
  }

  // ========== GERAÇÃO DE JOGOS ==========
  async generateGames(strategy, btn) {
    const originalText = btn.textContent;

    try {
      this.showLoading();
      btn.disabled = true;
      btn.textContent = 'Gerando...';

      console.log(`Gerando jogos para estratégia: ${strategy}`);

      // Gerar jogos localmente
      const jogos = this.generateGamesLocal(strategy, 10);

      // Armazenar resultados temporariamente
      this.gameResults = {
        estrategia: strategy,
        estrategiaNome: this.getStrategyName(strategy),
        jogos: jogos,
        data: new Date().toISOString().split('T')[0],
        investimento: jogos.length * this.valorBilhete // Valor oficial atualizado
      };

      this.showModal(strategy, jogos);

    } catch (error) {
      console.error('Erro ao gerar jogos:', error);
      alert('Erro ao gerar jogos. Tente novamente.');
    } finally {
      this.hideLoading();
      btn.disabled = false;
      btn.textContent = originalText;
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
    const atrasados = [8, 10, 12, 14, 16, 18, 20, 22, 24, 3, 5];
    return this.mixNumbers(atrasados, seed, 0.7);
  }

  estrategiaSequencias(seed) {
    const numeros = [];
    const allNumbers = Array.from({ length: 25 }, (_, i) => i + 1);

    while (numeros.length < 15) {
      const randomIndex = (seed * 7 + numeros.length * 13) % allNumbers.length;
      const num = allNumbers[randomIndex];

      const hasConsecutive = numeros.some(existing => Math.abs(existing - num) === 1);

      if (!numeros.includes(num) && (!hasConsecutive || numeros.length > 10)) {
        numeros.push(num);
      }
    }

    return numeros;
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
    const modal = document.getElementById('modal-jogos');
    const title = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');

    if (!modal || !title || !body) return;

    title.textContent = `${this.getStrategyName(strategy)} - ${jogos.length} Jogos Gerados`;

    body.innerHTML = `
      <div class="jogos-container">
        ${jogos.map((jogo, index) => `
          <div class="jogo-item">
            <div class="jogo-header">
              <strong>Jogo ${String(index + 1).padStart(2, '0')}</strong>
            </div>
            <div class="jogo-numeros">
              ${jogo.numeros.map(num => `
                <span class="jogo-numero">${String(num).padStart(2, '0')}</span>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
      <div class="modal-info">
        <p><strong>Investimento:</strong> R$ ${(jogos.length * 3.00).toFixed(2)} (${jogos.length} jogos × R$ 3,00)</p>
        <p><strong>Data:</strong> ${new Date().toLocaleDateString('pt-BR')}</p>
      </div>
    `;

    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
  }

  closeModal() {
    const modal = document.getElementById('modal-jogos');
    if (modal) {
      modal.style.display = 'none';
      document.body.style.overflow = '';
    }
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
      statusElement.className = status.includes('Erro') ? 'status-erro' : 'status-ok';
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
      <div class="historico-list">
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

// Inicializar aplicação
document.addEventListener('DOMContentLoaded', () => {
  console.log('Inicializando LotoFácil App...');
  window.app = new LotoFacilApp();
});
