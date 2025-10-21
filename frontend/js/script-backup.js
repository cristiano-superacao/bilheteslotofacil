// LotoFácil Estratégica - Sistema completo com API
class LotoFacilApp {
  constructor() {
    this.apiUrl = this.getApiUrl();
    this.historico = [];
    this.estrategias = [];
    this.init();
  }

  getApiUrl() {
    // Detectar se está rodando localmente ou em produção
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:4000/api';
    }
    // Para Netlify, usar as functions
    return '/.netlify/functions/api';
  }

  async init() {
    this.setupNavigation();
    this.setupGameGeneration();
    await this.loadEstrategias();
    await this.loadHistorico();
    this.updateHistoricoDisplay();
    this.updatePerformanceDisplay();
  }

  async loadEstrategias() {
    try {
      const response = await fetch(`${this.apiUrl}/estrategias`);
      const data = await response.json();
      this.estrategias = data.estrategias || data || [];
      console.log('Estratégias carregadas:', this.estrategias);
    } catch (error) {
      console.error('Erro ao carregar estratégias:', error);
      // Fallback para modo offline
      this.estrategias = [
        { id: 1, nome: 'Poder das Repetidas' },
        { id: 2, nome: 'Equilíbrio Par/Ímpar' },
        { id: 3, nome: 'Números Atrasados' }
      ];
    }
  }

  async loadHistorico() {
    try {
      const response = await fetch(`${this.apiUrl}/historico`);
      const data = await response.json();
      this.historico = data.historico || [];
      this.stats = data.stats || {};
      console.log('Histórico carregado:', this.historico.length, 'itens');
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
      // Fallback para localStorage
      this.historico = this.loadHistoricoLocal();
    }
  }

  setupNavigation() {
    document.querySelectorAll('.main-nav a').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        const targetId = link.getAttribute('href').replace('#', '');
        const target = document.getElementById(targetId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          // Update ARIA current
          document.querySelectorAll('.main-nav a').forEach(a => a.removeAttribute('aria-current'));
          link.setAttribute('aria-current', 'page');
        }
      });
    });
  }

  setupGameGeneration() {
    document.querySelectorAll('.btn[data-strategy]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const strategy = btn.dataset.strategy;
        await this.generateGames(strategy, btn);
      });
    });
  }

  async generateGames(strategy, btn) {
    const originalText = btn.textContent;

    try {
      btn.disabled = true;
      btn.textContent = 'Gerando jogos...';
      btn.setAttribute('aria-busy', 'true');

      // Chamar API para gerar jogos
      const response = await fetch(`${this.apiUrl}/jogos/gerar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          estrategia: strategy,
          quantidade: 10
        })
      });

      if (!response.ok) {
        throw new Error(`Erro na API: ${response.status}`);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Erro ao gerar jogos');
      }

      // Mostrar modal com jogos gerados
      this.showGamesModal(data.jogos, data.estrategia, data.jogosId);

    } catch (error) {
      console.error('Erro ao gerar jogos:', error);

      // Fallback: usar geração local
      try {
        const games = this.generateGamesLocal(strategy, 10);
        this.showGamesModal(games, this.getStrategyName(strategy), null);
      } catch (fallbackError) {
        alert('Erro ao gerar jogos. Verifique sua conexão e tente novamente.');
      }
    } finally {
      btn.disabled = false;
      btn.textContent = originalText;
      btn.removeAttribute('aria-busy');
    }
  }

  // Método de fallback para geração local
  generateGamesLocal(strategy, quantidade) {
    switch (strategy.toLowerCase()) {
      case 'repetidas':
      case 'poder das repetidas':
        return this.estrategiaRepetidas(quantidade);
      case 'par-impar':
      case 'equilíbrio par/ímpar':
        return this.estrategiaParImpar(quantidade);
      case 'atrasados':
      case 'números atrasados':
        return this.estrategiaAtrasados(quantidade);
      default:
        return this.estrategiaRepetidas(quantidade);
    }
  }

  estrategiaRepetidas() {
    // Simula números que "repetiram" do último concurso
    const numerosBase = [2, 5, 9, 13, 18, 21];
    return this.generateMultipleGames(10, numerosBase, 0.6);
  }

  estrategiaParImpar() {
    // Foca em equilíbrio 7-8 ou 8-7 entre pares e ímpares
    const games = [];
    for (let i = 0; i < 10; i++) {
      const parCount = Math.random() > 0.5 ? 7 : 8;
      const imparCount = 15 - parCount;

      const pares = this.getRandomNumbers([2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24], parCount);
      const impares = this.getRandomNumbers([1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25], imparCount);

      games.push([...pares, ...impares].sort((a, b) => a - b));
    }
    return games;
  }

  estrategiaAtrasados() {
    // Simula números "atrasados" (que não saem há mais tempo)
    const atrasados = [1, 7, 11, 14, 17, 19, 23, 25];
    return this.generateMultipleGames(10, atrasados, 0.7);
  }

  generateMultipleGames(count, preferredNumbers, preference = 0.5) {
    const games = [];
    for (let i = 0; i < count; i++) {
      games.push(this.generateSingleGame(preferredNumbers, preference));
    }
    return games;
  }

  generateSingleGame(preferredNumbers = [], preference = 0.3) {
    const allNumbers = Array.from({ length: 25 }, (_, i) => i + 1);
    const game = [];

    // Adiciona números preferenciais
    const preferredCount = Math.floor(15 * preference);
    const selectedPreferred = this.getRandomNumbers(preferredNumbers, Math.min(preferredCount, preferredNumbers.length));
    game.push(...selectedPreferred);

    // Completa com números aleatórios
    const remaining = allNumbers.filter(n => !game.includes(n));
    const needed = 15 - game.length;
    const selectedRemaining = this.getRandomNumbers(remaining, needed);
    game.push(...selectedRemaining);

    return game.sort((a, b) => a - b);
  }

  getRandomNumbers(array, count) {
    const shuffled = [...array].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  getStrategyName(strategy) {
    const names = {
      repetidas: 'Poder das Repetidas',
      'par-impar': 'Equilíbrio Par/Ímpar',
      atrasados: 'Números Atrasados'
    };
    return names[strategy] || strategy;
  }

  showGamesModal(games, strategyName, jogosId = null) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal" role="dialog" aria-labelledby="modal-title" aria-modal="true">
        <div class="modal-header">
          <h3 id="modal-title">Jogos Gerados - ${strategyName}</h3>
          <button class="modal-close" aria-label="Fechar modal">&times;</button>
        </div>
        <div class="modal-content">
          <div class="games-grid">
            ${games.map((game, index) => `
              <div class="game-card">
                <h4>Jogo ${index + 1}</h4>
                <div class="numbers">
                  ${game.map(num => `<span class="number">${num.toString().padStart(2, '0')}</span>`).join('')}
                </div>
              </div>
            `).join('')}
          </div>
          <div class="modal-actions">
            <button class="btn" onclick="window.print()">Imprimir Jogos</button>
            <button class="btn" id="save-games" ${!jogosId ? 'disabled' : ''}>
              ${jogosId ? 'Salvar no Histórico' : 'Jogos Offline'}
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Event listeners
    modal.querySelector('.modal-close').onclick = () => modal.remove();

    const saveBtn = modal.querySelector('#save-games');
    if (jogosId && saveBtn) {
      saveBtn.onclick = async () => {
        try {
          saveBtn.disabled = true;
          saveBtn.textContent = 'Salvando...';

          await this.salvarApostas(jogosId);
          alert('Jogos salvos no histórico!');
          modal.remove();

          // Recarregar histórico
          await this.loadHistorico();
          this.updateHistoricoDisplay();
          this.updatePerformanceDisplay();

        } catch (error) {
          console.error('Erro ao salvar apostas:', error);
          alert('Erro ao salvar no histórico. Tente novamente.');
          saveBtn.disabled = false;
          saveBtn.textContent = 'Salvar no Histórico';
        }
      };
    }

    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    modal.querySelector('.modal-close').focus();
  }

  async salvarApostas(jogosId) {
    const response = await fetch(`${this.apiUrl}/jogos/apostar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ jogosId })
    });

    if (!response.ok) {
      throw new Error(`Erro na API: ${response.status}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Erro ao salvar apostas');
    }

    return data;
  }

  updateHistoricoDisplay() {
    const container = document.getElementById('historico-content');
    if (!container) return;

    if (this.historico.length === 0) {
      container.innerHTML = `
        <p>Nenhuma aposta no histórico ainda.</p>
        <p>Gere alguns jogos e salve-os no histórico para acompanhar seus resultados!</p>
      `;
      return;
    }

    const stats = this.stats || {
      totalApostas: this.historico.length,
      totalInvestido: this.historico.reduce((sum, entry) => sum + (entry.investimento || 3), 0),
      totalGanhos: this.historico.reduce((sum, entry) => sum + (entry.premio || 0), 0)
    };

    container.innerHTML = `
      <div class="historico-stats">
        <div class="stat-card">
          <span class="stat-number">${stats.totalApostas}</span>
          <span class="stat-label">Apostas</span>
        </div>
        <div class="stat-card">
          <span class="stat-number">R$ ${stats.totalInvestido.toFixed(2)}</span>
          <span class="stat-label">Investido</span>
        </div>
        <div class="stat-card">
          <span class="stat-number">R$ ${stats.totalGanhos.toFixed(2)}</span>
          <span class="stat-label">Ganhos</span>
        </div>
        <div class="stat-card">
          <span class="stat-number ${stats.saldoGeral >= 0 ? 'positive' : 'negative'}">
            R$ ${(stats.saldoGeral || (stats.totalGanhos - stats.totalInvestido)).toFixed(2)}
          </span>
          <span class="stat-label">Saldo</span>
        </div>
      </div>

      <div class="historico-list">
        ${this.historico.slice(-5).reverse().map(entry => `
          <div class="historico-item">
            <div class="historico-header">
              <span class="data">${entry.data}</span>
              <span class="estrategia">${entry.estrategia}</span>
              ${entry.acertos !== undefined ? `<span class="acertos">${entry.acertos} acertos</span>` : ''}
            </div>
            <div class="investimento-detalhes">
              <span>Investimento: R$ ${(entry.investimento || 3).toFixed(2)}</span>
              ${entry.premio ? `<span class="premio">Prêmio: R$ ${entry.premio.toFixed(2)}</span>` : ''}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="historico-actions">
        <button class="btn btn-secondary" onclick="app.conferirResultados()">Conferir Resultados</button>
        <button class="btn btn-danger" onclick="app.limparHistorico()">Limpar Histórico</button>
      </div>
    `;
  }

  updatePerformanceDisplay() {
    const container = document.getElementById('performance-content');
    if (!container || this.historico.length === 0) return;

    container.innerHTML = `
      <div class="performance-grid">
        <div class="performance-card">
          <h4>Total de Jogos</h4>
          <span class="performance-number">${this.historico.reduce((sum, entry) => sum + entry.jogos.length, 0)}</span>
        </div>
        <div class="performance-card">
          <h4>Estratégias Usadas</h4>
          <span class="performance-number">${new Set(this.historico.map(entry => entry.estrategia)).size}</span>
        </div>
        <div class="performance-card">
          <h4>Investimento Total</h4>
          <span class="performance-number">R$ ${this.historico.reduce((sum, entry) => sum + entry.investimento, 0).toFixed(2)}</span>
        </div>
      </div>
    `;
  }

  // Métodos de fallback para localStorage
  loadHistoricoLocal() {
    try {
      const saved = localStorage.getItem('lotofacil-historico');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Erro ao carregar histórico local:', error);
      return [];
    }
  }

  saveHistoricoLocal() {
    try {
      localStorage.setItem('lotofacil-historico', JSON.stringify(this.historico));
    } catch (error) {
      console.error('Erro ao salvar histórico local:', error);
    }
  }

  async conferirResultados() {
    const concurso = prompt('Digite o número do concurso:');
    const numerosSorteados = prompt('Digite os 15 números sorteados (separados por vírgula):');

    if (!concurso || !numerosSorteados) return;

    try {
      const numeros = numerosSorteados.split(',').map(n => parseInt(n.trim())).filter(n => n >= 1 && n <= 25);

      if (numeros.length !== 15) {
        alert('Por favor, digite exatamente 15 números válidos (de 1 a 25).');
        return;
      }

      const response = await fetch(`${this.apiUrl}/historico/conferir`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          concurso: parseInt(concurso),
          numerosSorteados: numeros
        })
      });

      if (!response.ok) {
        throw new Error(`Erro na API: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        alert(`Resultados conferidos! ${data.totalConferido} apostas foram atualizadas.`);
        await this.loadHistorico();
        this.updateHistoricoDisplay();
        this.updatePerformanceDisplay();
      } else {
        throw new Error(data.error);
      }

    } catch (error) {
      console.error('Erro ao conferir resultados:', error);
      alert('Erro ao conferir resultados. Verifique os dados e tente novamente.');
    }
  }

  async limparHistorico() {
    if (!confirm('Tem certeza que deseja limpar todo o histórico? Esta ação não pode ser desfeita.')) {
      return;
    }

    try {
      const response = await fetch(`${this.apiUrl}/historico/limpar`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Erro na API: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        this.historico = [];
        this.stats = {};
        this.updateHistoricoDisplay();
        this.updatePerformanceDisplay();
        alert('Histórico limpo com sucesso!');
      } else {
        throw new Error(data.error);
      }

    } catch (error) {
      console.error('Erro ao limpar histórico:', error);
      // Fallback: limpar localStorage
      localStorage.removeItem('lotofacil-historico');
      this.historico = [];
      this.updateHistoricoDisplay();
      this.updatePerformanceDisplay();
      alert('Histórico local limpo.');
    }
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.app = new LotoFacilApp();
});
