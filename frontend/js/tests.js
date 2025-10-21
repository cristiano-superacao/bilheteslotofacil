// Testes básicos para validar funcionalidades principais
class LotoFacilTests {
  constructor() {
    this.tests = [];
    this.passed = 0;
    this.failed = 0;
  }

  assert(condition, message) {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      this.passed++;
    } else {
      console.error(`❌ FAIL: ${message}`);
      this.failed++;
    }
    this.tests.push({ message, passed: condition });
  }

  runTests() {
    console.log('🧪 Iniciando testes do LotoFácil Estratégica...\n');

    // Test 1: Verificar se a classe principal existe
    this.assert(typeof LotoFacilApp === 'function', 'Classe LotoFacilApp existe');

    // Test 2: Criar instância da app
    const app = new LotoFacilApp();
    this.assert(app instanceof LotoFacilApp, 'Instância da app criada com sucesso');

    // Test 3: Verificar métodos essenciais
    this.assert(typeof app.generateSingleGame === 'function', 'Método generateSingleGame existe');
    this.assert(typeof app.estrategiaRepetidas === 'function', 'Estratégia Repetidas existe');
    this.assert(typeof app.estrategiaParImpar === 'function', 'Estratégia Par/Ímpar existe');
    this.assert(typeof app.estrategiaAtrasados === 'function', 'Estratégia Atrasados existe');

    // Test 4: Testar geração de jogo único
    const jogo = app.generateSingleGame();
    this.assert(Array.isArray(jogo), 'Jogo gerado é um array');
    this.assert(jogo.length === 15, 'Jogo tem exatamente 15 números');
    this.assert(jogo.every(n => n >= 1 && n <= 25), 'Todos os números estão entre 1 e 25');
    this.assert(new Set(jogo).size === 15, 'Todos os números são únicos');
    this.assert(jogo.every((n, i) => i === 0 || n > jogo[i-1]), 'Números estão ordenados');

    // Test 5: Testar estratégias
    const jogosRepetidas = app.estrategiaRepetidas();
    this.assert(Array.isArray(jogosRepetidas), 'Estratégia Repetidas retorna array');
    this.assert(jogosRepetidas.length === 10, 'Estratégia Repetidas gera 10 jogos');
    
    const jogosParImpar = app.estrategiaParImpar();
    this.assert(Array.isArray(jogosParImpar), 'Estratégia Par/Ímpar retorna array');
    this.assert(jogosParImpar.length === 10, 'Estratégia Par/Ímpar gera 10 jogos');

    // Test 6: Testar localStorage
    const historicoTeste = [{ id: 1, data: '01/01/2024', estrategia: 'Teste' }];
    app.historico = historicoTeste;
    app.saveHistorico();
    
    const historicoCarregado = app.loadHistorico();
    this.assert(Array.isArray(historicoCarregado), 'Histórico carregado é array');
    this.assert(historicoCarregado.length > 0, 'Histórico contém dados após salvar');

    // Test 7: Testar elementos DOM essenciais
    this.assert(document.getElementById('inicio') !== null, 'Seção início existe');
    this.assert(document.getElementById('analises') !== null, 'Seção análises existe');
    this.assert(document.getElementById('historico') !== null, 'Seção histórico existe');
    this.assert(document.getElementById('performance') !== null, 'Seção performance existe');
    this.assert(document.querySelectorAll('.btn[data-strategy]').length >= 3, 'Botões de estratégia existem');

    // Resultados finais
    console.log(`\n📊 Resultados dos testes:`);
    console.log(`✅ Passaram: ${this.passed}`);
    console.log(`❌ Falharam: ${this.failed}`);
    console.log(`📈 Sucesso: ${((this.passed / (this.passed + this.failed)) * 100).toFixed(1)}%`);
    
    if (this.failed === 0) {
      console.log('🎉 Todos os testes passaram! A aplicação está funcionando corretamente.');
    } else {
      console.log('⚠️ Alguns testes falharam. Verifique os problemas acima.');
    }

    return { passed: this.passed, failed: this.failed, tests: this.tests };
  }
}

// Executar testes quando página carrega
document.addEventListener('DOMContentLoaded', () => {
  // Aguarda um pouco para garantir que a app principal inicializou
  setTimeout(() => {
    const tests = new LotoFacilTests();
    window.testResults = tests.runTests();
  }, 1000);
});

// Função global para executar testes manualmente
window.runTests = () => {
  const tests = new LotoFacilTests();
  return tests.runTests();
};