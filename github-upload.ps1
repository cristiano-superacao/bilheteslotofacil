# Script para upload direto via API do GitHub
# Uso: .\github-upload.ps1 -Token "seu_token_aqui"

param(
  [Parameter(Mandatory = $true)]
  [string]$Token
)

$ErrorActionPreference = "Stop"

# Configurações
$owner = "cristiano-superacao"
$repo = "bilheteslotofacil"
$branch = "main"
$baseUrl = "https://api.github.com"

# Headers para autenticação
$headers = @{
  "Authorization"        = "Bearer $Token"
  "Accept"               = "application/vnd.github+json"
  "X-GitHub-Api-Version" = "2022-11-28"
  "User-Agent"           = "PowerShell-GitHub-Client"
}

Write-Host "🚀 Iniciando upload para GitHub..." -ForegroundColor Cyan
Write-Host "Repositório: https://github.com/$owner/$repo" -ForegroundColor Yellow
Write-Host ""

# Função para converter arquivo para base64
function Get-FileContentBase64 {
  param([string]$FilePath)

  $content = Get-Content $FilePath -Raw -Encoding UTF8
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($content)
  return [System.Convert]::ToBase64String($bytes)
}

# Função para fazer upload de um arquivo
function Upload-FileToGitHub {
  param(
    [string]$LocalPath,
    [string]$GitHubPath,
    [string]$CommitMessage
  )

  try {
    Write-Host "📤 Enviando: $GitHubPath" -ForegroundColor Yellow

    # Verificar se arquivo existe no GitHub (para atualizar em vez de criar)
    $checkUrl = "$baseUrl/repos/$owner/$repo/contents/$GitHubPath"
    $existingSha = $null

    try {
      $existing = Invoke-RestMethod -Uri $checkUrl -Headers $headers -Method GET
      $existingSha = $existing.sha
      Write-Host "   ↻ Atualizando arquivo existente" -ForegroundColor Gray
    }
    catch {
      Write-Host "   ✨ Criando novo arquivo" -ForegroundColor Gray
    }

    # Preparar conteúdo
    $base64Content = Get-FileContentBase64 $LocalPath

    # Corpo da requisição
    $body = @{
      message = $CommitMessage
      content = $base64Content
      branch  = $branch
    }

    # Adicionar SHA se arquivo existir (para atualização)
    if ($existingSha) {
      $body.sha = $existingSha
    }

    $jsonBody = $body | ConvertTo-Json -Depth 10

    # Fazer upload
    $response = Invoke-RestMethod -Uri $checkUrl -Method PUT -Headers $headers -Body $jsonBody -ContentType "application/json"

    Write-Host "   ✅ Sucesso!" -ForegroundColor Green
    return $true
  }
  catch {
    Write-Host "   ❌ Erro: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
      $errorDetail = $_.Exception.Response | ConvertFrom-Json -ErrorAction SilentlyContinue
      if ($errorDetail.message) {
        Write-Host "      Detalhes: $($errorDetail.message)" -ForegroundColor Red
      }
    }
    return $false
  }
}

# Lista de arquivos para upload
$filesToUpload = @(
  @{ Local = "frontend\index.html"; Remote = "frontend/index.html" },
  @{ Local = "frontend\css\style.css"; Remote = "frontend/css/style.css" },
  @{ Local = "frontend\css\api-styles.css"; Remote = "frontend/css/api-styles.css" },
  @{ Local = "frontend\css\strategy-modal.css"; Remote = "frontend/css/strategy-modal.css" },
  @{ Local = "frontend\js\script.js"; Remote = "frontend/js/script.js" },
  @{ Local = "netlify.toml"; Remote = "netlify.toml" },
  @{ Local = "README.md"; Remote = "README.md" },
  @{ Local = ".gitignore"; Remote = ".gitignore" }
)

# Verificar se arquivos existem
Write-Host "🔍 Verificando arquivos..." -ForegroundColor Cyan
$missingFiles = @()
foreach ($file in $filesToUpload) {
  if (-not (Test-Path $file.Local)) {
    $missingFiles += $file.Local
    Write-Host "❌ Não encontrado: $($file.Local)" -ForegroundColor Red
  }
  else {
    Write-Host "✅ Encontrado: $($file.Local)" -ForegroundColor Green
  }
}

if ($missingFiles.Count -gt 0) {
  Write-Host ""
  Write-Host "❌ Alguns arquivos não foram encontrados. Verifique se está no diretório correto." -ForegroundColor Red
  exit 1
}

Write-Host ""
Write-Host "📦 Iniciando upload de $($filesToUpload.Count) arquivos..." -ForegroundColor Cyan
Write-Host ""

# Fazer upload dos arquivos
$successCount = 0
$commitMessage = "feat: Sistema completo LotoFácil com 10 estratégias, modais informativos e API oficial"

foreach ($file in $filesToUpload) {
  if (Upload-FileToGitHub -LocalPath $file.Local -GitHubPath $file.Remote -CommitMessage $commitMessage) {
    $successCount++
  }

  # Pequena pausa para evitar rate limiting
  Start-Sleep -Milliseconds 1000
}

Write-Host ""
Write-Host "📊 RESULTADO DO UPLOAD" -ForegroundColor Magenta
Write-Host "======================" -ForegroundColor Magenta
Write-Host "✅ Arquivos enviados: $successCount/$($filesToUpload.Count)" -ForegroundColor Green
Write-Host "🔗 Repositório: https://github.com/$owner/$repo" -ForegroundColor Cyan

if ($successCount -eq $filesToUpload.Count) {
  Write-Host ""
  Write-Host "🎉 UPLOAD CONCLUÍDO COM SUCESSO!" -ForegroundColor Green
  Write-Host ""
  Write-Host "🌐 Próximo passo - Deploy no Netlify:" -ForegroundColor Yellow
  Write-Host "1. Acesse: https://app.netlify.com/" -ForegroundColor White
  Write-Host "2. New site from Git → GitHub" -ForegroundColor White
  Write-Host "3. Selecione: $owner/$repo" -ForegroundColor White
  Write-Host "4. Branch: $branch" -ForegroundColor White
  Write-Host "5. Publish directory: frontend" -ForegroundColor White
  Write-Host "6. Deploy site" -ForegroundColor White
  Write-Host "7. Site settings → Change site name → bilheteslotofacil" -ForegroundColor White
  Write-Host ""
  Write-Host "🎯 URL final: https://bilheteslotofacil.netlify.app" -ForegroundColor Cyan
}
else {
  Write-Host ""
  Write-Host "⚠️ Alguns arquivos falharam no upload. Verifique os erros acima." -ForegroundColor Yellow
}
