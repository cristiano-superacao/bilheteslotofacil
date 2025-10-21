# Script para publicar automaticamente no GitHub
# Requer um Personal Access Token do GitHub

param(
  [string]$Token = $env:GITHUB_TOKEN,
  [string]$Owner = "cristiano-superacao",
  [string]$Repo = "bilheteslotofacil"
)

$ErrorActionPreference = "Stop"

Write-Host "🚀 Publicando LotoFácil Estratégica no GitHub" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan

# Verificar se o token foi fornecido
if (-not $Token) {
  Write-Host "❌ Token do GitHub necessário!" -ForegroundColor Red
  Write-Host "📝 Para criar um token:" -ForegroundColor Yellow
  Write-Host "1. Acesse: https://github.com/settings/tokens" -ForegroundColor White
  Write-Host "2. Clique em 'Generate new token (classic)'" -ForegroundColor White
  Write-Host "3. Selecione: repo, admin:repo_hook" -ForegroundColor White
  Write-Host "4. Execute: " -NoNewline -ForegroundColor White
  Write-Host "`$env:GITHUB_TOKEN='seu_token_aqui'" -ForegroundColor Gray
  Write-Host "5. Execute novamente este script" -ForegroundColor White
  exit 1
}

$baseUrl = "https://api.github.com"
$headers = @{
  "Authorization" = "Bearer $Token"
  "Accept"        = "application/vnd.github.v3+json"
  "User-Agent"    = "PowerShell-GitHub-Uploader"
}

# Função para fazer upload de arquivo
function Upload-File {
  param(
    [string]$FilePath,
    [string]$GitHubPath,
    [string]$Message
  )

  try {
    $content = Get-Content $FilePath -Raw -Encoding UTF8
    $contentBytes = [System.Text.Encoding]::UTF8.GetBytes($content)
    $contentBase64 = [System.Convert]::ToBase64String($contentBytes)

    $body = @{
      message = $Message
      content = $contentBase64
      branch  = "main"
    } | ConvertTo-Json

    $url = "$baseUrl/repos/$Owner/$Repo/contents/$GitHubPath"

    Write-Host "📤 Enviando: $GitHubPath" -ForegroundColor Yellow

    $response = Invoke-RestMethod -Uri $url -Method PUT -Headers $headers -Body $body -ContentType "application/json"

    Write-Host "✅ Enviado: $GitHubPath" -ForegroundColor Green
    return $true
  }
  catch {
    Write-Host "❌ Erro ao enviar $GitHubPath : $($_.Exception.Message)" -ForegroundColor Red
    return $false
  }
}

# Verificar se o repositório existe
try {
  $repoUrl = "$baseUrl/repos/$Owner/$Repo"
  $repo = Invoke-RestMethod -Uri $repoUrl -Headers $headers
  Write-Host "✅ Repositório encontrado: $($repo.full_name)" -ForegroundColor Green
}
catch {
  Write-Host "❌ Repositório não encontrado ou sem acesso!" -ForegroundColor Red
  Write-Host "📝 Verifique se o repositório existe e o token tem permissões" -ForegroundColor Yellow
  exit 1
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

$successCount = 0
$totalFiles = $filesToUpload.Count

Write-Host "📦 Enviando $totalFiles arquivos..." -ForegroundColor Cyan

foreach ($file in $filesToUpload) {
  if (Test-Path $file.Local) {
    if (Upload-File -FilePath $file.Local -GitHubPath $file.Remote -Message "feat: Atualização automática do sistema LotoFácil") {
      $successCount++
    }
    Start-Sleep -Milliseconds 500  # Evitar rate limit
  }
  else {
    Write-Host "⚠️  Arquivo não encontrado: $($file.Local)" -ForegroundColor Yellow
  }
}

Write-Host ""
Write-Host "📊 RESULTADO DO UPLOAD" -ForegroundColor Magenta
Write-Host "=====================" -ForegroundColor Magenta
Write-Host "✅ Arquivos enviados: $successCount/$totalFiles" -ForegroundColor Green
Write-Host "🔗 Repositório: https://github.com/$Owner/$Repo" -ForegroundColor Cyan

if ($successCount -eq $totalFiles) {
  Write-Host ""
  Write-Host "🎉 UPLOAD CONCLUÍDO COM SUCESSO!" -ForegroundColor Green
  Write-Host "🌐 Agora configure o Netlify:" -ForegroundColor Yellow
  Write-Host "1. Acesse: https://app.netlify.com/" -ForegroundColor White
  Write-Host "2. New site from Git → GitHub → $Owner/$Repo" -ForegroundColor White
  Write-Host "3. Publish directory: frontend" -ForegroundColor White
  Write-Host "4. Deploy site" -ForegroundColor White
  Write-Host "🎯 Site final: https://bilheteslotofacil.netlify.app" -ForegroundColor Cyan
}
else {
  Write-Host "⚠️  Alguns arquivos não foram enviados. Verifique os erros acima." -ForegroundColor Yellow
}
