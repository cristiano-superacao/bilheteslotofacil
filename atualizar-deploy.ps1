# Script para atualizar GitHub e deploy no Netlify
# Requer token do GitHub como parâmetro

param(
  [string]$GitHubToken = $env:GITHUB_TOKEN
)

if (-not $GitHubToken) {
  Write-Host "❌ Token do GitHub necessário!" -ForegroundColor Red
  Write-Host ""
  Write-Host "📝 Como obter um token:" -ForegroundColor Yellow
  Write-Host "1. Acesse: https://github.com/settings/tokens" -ForegroundColor White
  Write-Host "2. Generate new token (classic)" -ForegroundColor White
  Write-Host "3. Nome: LotoFacil Deploy" -ForegroundColor White
  Write-Host "4. Selecione: repo (todas as permissões)" -ForegroundColor White
  Write-Host "5. Generate token e copie" -ForegroundColor White
  Write-Host ""
  Write-Host "💻 Como usar:" -ForegroundColor Cyan
  Write-Host "`$env:GITHUB_TOKEN='seu_token_aqui'" -ForegroundColor Gray
  Write-Host ".\atualizar-deploy.ps1" -ForegroundColor Gray
  Write-Host ""
  Write-Host "🌐 Abrindo página para criar token..." -ForegroundColor Yellow
  Start-Process "https://github.com/settings/tokens/new"
  exit 1
}

$owner = "cristiano-superacao"
$repo = "bilheteslotofacil"
$baseUrl = "https://api.github.com"

$headers = @{
  "Authorization"        = "Bearer $GitHubToken"
  "Accept"               = "application/vnd.github+json"
  "X-GitHub-Api-Version" = "2022-11-28"
  "User-Agent"           = "PowerShell-LotoFacil-Deploy"
}

Write-Host "🚀 ATUALIZANDO GITHUB E DEPLOY NETLIFY" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

# Função para upload de arquivo
function Upload-File {
  param($LocalPath, $GitHubPath)

  try {
    Write-Host "📤 $GitHubPath" -ForegroundColor Yellow

    # Ler arquivo e converter para base64
    $content = Get-Content $LocalPath -Raw -Encoding UTF8
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($content)
    $base64 = [Convert]::ToBase64String($bytes)

    # Verificar se arquivo já existe (para obter SHA)
    $fileUrl = "$baseUrl/repos/$owner/$repo/contents/$GitHubPath"
    $sha = $null

    try {
      $existing = Invoke-RestMethod -Uri $fileUrl -Headers $headers -Method GET
      $sha = $existing.sha
    }
    catch {
      # Arquivo não existe, será criado
    }

    # Preparar dados para upload
    $body = @{
      message = "update: Atualização automática do sistema LotoFácil"
      content = $base64
    }

    if ($sha) {
      $body.sha = $sha
    }

    # Fazer upload
    $result = Invoke-RestMethod -Uri $fileUrl -Method PUT -Headers $headers -Body ($body | ConvertTo-Json) -ContentType "application/json"

    Write-Host "  ✅ Sucesso" -ForegroundColor Green
    return $true
  }
  catch {
    Write-Host "  ❌ Erro: $($_.Exception.Message)" -ForegroundColor Red
    return $false
  }
}

# Lista de arquivos para upload
$files = @(
  @{Local = "frontend\index.html"; Remote = "frontend/index.html" },
  @{Local = "frontend\css\style.css"; Remote = "frontend/css/style.css" },
  @{Local = "frontend\css\api-styles.css"; Remote = "frontend/css/api-styles.css" },
  @{Local = "frontend\css\strategy-modal.css"; Remote = "frontend/css/strategy-modal.css" },
  @{Local = "frontend\js\script.js"; Remote = "frontend/js/script.js" },
  @{Local = "netlify.toml"; Remote = "netlify.toml" },
  @{Local = "README.md"; Remote = "README.md" },
  @{Local = ".gitignore"; Remote = ".gitignore" }
)

Write-Host "📦 Verificando arquivos..." -ForegroundColor Cyan
foreach ($file in $files) {
  if (Test-Path $file.Local) {
    Write-Host "✅ $($file.Local)" -ForegroundColor Green
  }
  else {
    Write-Host "❌ $($file.Local) não encontrado" -ForegroundColor Red
  }
}

Write-Host ""
Write-Host "🌐 Fazendo upload para GitHub..." -ForegroundColor Cyan

$success = 0
foreach ($file in $files) {
  if (Test-Path $file.Local) {
    if (Upload-File $file.Local $file.Remote) {
      $success++
    }
    Start-Sleep -Milliseconds 500
  }
}

Write-Host ""
Write-Host "📊 RESULTADO: $success/$($files.Count) arquivos atualizados" -ForegroundColor Magenta

if ($success -eq $files.Count) {
  Write-Host "✅ GitHub atualizado com sucesso!" -ForegroundColor Green
  Write-Host "🔗 https://github.com/$owner/$repo" -ForegroundColor Cyan

  Write-Host ""
  Write-Host "🌐 CONFIGURANDO DEPLOY NETLIFY..." -ForegroundColor Yellow

  # Abrir Netlify
  Start-Process "https://app.netlify.com/"
  Start-Sleep 2

  Write-Host ""
  Write-Host "📋 INSTRUÇÕES NETLIFY:" -ForegroundColor Green
  Write-Host "1. ✅ GitHub já atualizado" -ForegroundColor Gray
  Write-Host "2. 🌐 Netlify aberto no navegador" -ForegroundColor Gray
  Write-Host "3. 🔗 New site from Git → GitHub" -ForegroundColor White
  Write-Host "4. 📁 Selecione: $owner/$repo" -ForegroundColor White
  Write-Host "5. ⚙️  Build settings:" -ForegroundColor White
  Write-Host "   - Build command: (deixe vazio)" -ForegroundColor Gray
  Write-Host "   - Publish directory: frontend" -ForegroundColor Gray
  Write-Host "6. 🚀 Deploy site" -ForegroundColor White
  Write-Host "7. 🏷️  Site settings → Change site name → bilheteslotofacil" -ForegroundColor White
  Write-Host ""
  Write-Host "🎯 URL FINAL: https://bilheteslotofacil.netlify.app" -ForegroundColor Cyan

}
else {
  Write-Host "⚠️ Alguns arquivos falharam. Tente novamente." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "🎉 PROCESSO INICIADO!" -ForegroundColor Green
