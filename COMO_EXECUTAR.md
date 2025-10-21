# 🚀 Como executar sem Python/Node.js

Se você não tem Python ou Node.js instalado, aqui estão alternativas:

## Opção 1: Live Server (VS Code Extension)
1. Instale a extensão "Live Server" no VS Code
2. Clique com botão direito no `index.html`
3. Selecione "Open with Live Server"

## Opção 2: Outros servidores locais
- **PHP**: `php -S localhost:8000` (se você tem PHP)
- **Browser direto**: Abra `index.html` diretamente no navegador (algumas funcionalidades podem não funcionar devido a CORS)

## Opção 3: Instalar Python rapidamente
```powershell
# Via Microsoft Store (recomendado)
winget install Python.Python.3.11

# Ou baixar de python.org
```

Depois rode:
```powershell
python -m http.server 8000
```

## Opção 4: Instalar Node.js
```powershell
# Via winget
winget install OpenJS.NodeJS

# Depois use:
npx http-server -p 8000
```

## 🎯 Para testar agora mesmo
Abra `index.html` diretamente no Chrome/Edge. A maioria das funcionalidades funcionará, exceto possíveis restrições de localStorage em alguns navegadores.

**URL de teste**: file:///C:/Users/Farmacia%20L7/Desktop/Cristiano/Loto_Facil/index.html