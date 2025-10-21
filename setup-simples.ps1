# Setup do Projeto para GitHub e Netlify

Write-Host "Setup do LotoFacil Estrategica" -ForegroundColor Cyan
Write-Host "==============================" -ForegroundColor Cyan
Write-Host ""

# Verificar se o Git esta instalado
if (Get-Command git -ErrorAction SilentlyContinue) {
  Write-Host "Git encontrado" -ForegroundColor Green

  # Inicializar repositorio se nao existir
  if (-not (Test-Path ".git")) {
    Write-Host "Inicializando repositorio Git..." -ForegroundColor Yellow
    git init
  }

  # Configurar remote para o GitHub
  Write-Host "Configurando remote do GitHub..." -ForegroundColor Yellow
  $remote = git remote get-url origin 2>$null
  if ($LASTEXITCODE -ne 0) {
    git remote add origin https://github.com/cristiano-superacao/bilheteslotofacil.git
    Write-Host "Remote adicionado" -ForegroundColor Green
  }
  else {
    Write-Host "Remote ja configurado" -ForegroundColor Green
  }

  # Substituir README.md
  if (Test-Path "README-novo.md") {
    Copy-Item "README-novo.md" "README.md" -Force
    Remove-Item "README-novo.md"
    Write-Host "README.md atualizado" -ForegroundColor Green
  }

  # Adicionar arquivos
  Write-Host "Adicionando arquivos ao Git..." -ForegroundColor Yellow
  git add .

  # Fazer commit
  Write-Host "Fazendo commit..." -ForegroundColor Yellow
  git commit -m "feat: Sistema completo LotoFacil com 10 estrategias"

  # Push para GitHub
  Write-Host "Enviando para GitHub..." -ForegroundColor Yellow
  git branch -M main
  git push -u origin main

  Write-Host ""
  Write-Host "Projeto enviado para GitHub com sucesso!" -ForegroundColor Green

}
else {
  Write-Host "Git nao encontrado!" -ForegroundColor Red
  Write-Host "Instale o Git: https://git-scm.com/download/windows" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "DEPLOY NO NETLIFY" -ForegroundColor Magenta
Write-Host "=================" -ForegroundColor Magenta
Write-Host ""
Write-Host "Para fazer deploy no Netlify:" -ForegroundColor White
Write-Host "1. Acesse: https://app.netlify.com/" -ForegroundColor Yellow
Write-Host "2. Conecte sua conta GitHub" -ForegroundColor Yellow
Write-Host "3. Clique em New site from Git" -ForegroundColor Yellow
Write-Host "4. Selecione: cristiano-superacao/bilheteslotofacil" -ForegroundColor Yellow
Write-Host "5. Build command: (deixe vazio)" -ForegroundColor Yellow
Write-Host "6. Publish directory: frontend" -ForegroundColor Yellow
Write-Host "7. Clique em Deploy site" -ForegroundColor Yellow
Write-Host "8. Change site name para: bilheteslotofacil" -ForegroundColor Yellow
Write-Host ""
Write-Host "Site disponivel em: https://bilheteslotofacil.netlify.app" -ForegroundColor Green
