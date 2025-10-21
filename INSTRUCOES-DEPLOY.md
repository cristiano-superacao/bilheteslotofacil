# 📋 INSTRUÇÕES PARA DEPLOY - LotoFácil Estratégica

## 🚀 Passo a Passo para GitHub e Netlify

### 📁 PARTE 1: Upload para GitHub

#### Opção A: Via GitHub Web (Mais Fácil)

1. **Acesse**: https://github.com/cristiano-superacao/bilheteslotofacil
2. **Faça login** na sua conta GitHub
3. **Clique em "uploading an existing file"** ou no botão de upload
4. **Arraste TODOS os arquivos** da pasta `Loto_Facil` para a área de upload
5. **Estrutura que deve ser enviada**:
   ```
   frontend/
   ├── index.html
   ├── css/
   │   ├── style.css
   │   ├── api-styles.css
   │   └── strategy-modal.css
   └── js/
       └── script.js
   netlify.toml
   README.md
   .gitignore
   ```
6. **Escreva uma mensagem de commit**: "feat: Sistema completo LotoFácil com 10 estratégias"
7. **Clique em "Commit changes"**

#### Opção B: Via Git (Se tiver Git instalado)

```bash
git init
git remote add origin https://github.com/cristiano-superacao/bilheteslotofacil.git
git add .
git commit -m "feat: Sistema completo LotoFácil com 10 estratégias"
git branch -M main
git push -u origin main
```

### 🌐 PARTE 2: Deploy no Netlify

1. **Acesse**: https://app.netlify.com/
2. **Faça login** com sua conta GitHub
3. **Clique em "New site from Git"**
4. **Selecione "GitHub"** como provider
5. **Escolha o repositório**: `cristiano-superacao/bilheteslotofacil`
6. **Configurações de Build**:
   - **Build command**: `echo 'Deploy direto'` (ou deixe vazio)
   - **Publish directory**: `frontend`
   - **Branch to deploy**: `main`
7. **Clique em "Deploy site"**
8. **Aguarde o deploy** (alguns minutos)
9. **Mude o nome do site**:
   - Vá em **Site settings**
   - Clique em **Change site name**
   - Digite: `bilheteslotofacil`
   - Confirme

### ✅ VERIFICAÇÃO FINAL

Após o deploy, seu site estará disponível em:
**https://bilheteslotofacil.netlify.app**

### 🔧 Configurações Automáticas

O arquivo `netlify.toml` já está configurado com:

- ✅ Deploy automático da pasta `frontend`
- ✅ Headers de segurança
- ✅ Redirecionamentos para SPA
- ✅ Configurações otimizadas

### 📱 Funcionalidades do Site

Após o deploy, os usuários poderão:

- ✅ Gerar bilhetes com 10 estratégias diferentes
- ✅ Ver informações detalhadas de cada estratégia (botões "Saiba mais")
- ✅ Acompanhar resultados oficiais da Caixa
- ✅ Salvar apostas no histórico
- ✅ Analisar performance de acertos
- ✅ Interface responsiva (desktop/mobile)

### 🎯 Próximos Passos

1. **Teste todas as funcionalidades** no site publicado
2. **Verifique os botões "Gerar bilhete"** de todas as estratégias
3. **Teste os botões "Saiba mais"** para ver os modais informativos
4. **Confirme a integração** com a API oficial da Caixa

### 🔄 Atualizações Futuras

Para futuras atualizações:

1. Faça as alterações nos arquivos locais
2. Envie para o GitHub (via upload ou Git)
3. O Netlify fará deploy automático

### 📞 Suporte

Se houver algum problema:

- Verifique se todos os arquivos foram enviados
- Confirme se a pasta `frontend` está na raiz do repositório
- Verifique os logs de deploy no Netlify

---

**🎉 Parabéns! Seu sistema LotoFácil Estratégica estará online!**
