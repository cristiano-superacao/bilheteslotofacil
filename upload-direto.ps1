# Upload direto para GitHub via PowerShell
param([string]$Token)

if (-not $Token) {
  Write-Host "USO: .\upload-direto.ps1 -Token SEU_TOKEN_GITHUB" -ForegroundColor Yellow
  Write-Host ""
  Write-Host "Para criar token:" -ForegroundColor Cyan
  Write-Host "1. https://github.com/settings/tokens" -ForegroundColor White
  Write-Host "2. Generate new token (classic)" -ForegroundColor White
  Write-Host "3. Selecione: repo" -ForegroundColor White
  Write-Host "4. Copy token" -ForegroundColor White
  Write-Host ""
  Write-Host "Depois execute:" -ForegroundColor Yellow
  Write-Host ".\upload-direto.ps1 -Token seu_token_aqui" -ForegroundColor Gray
  exit
}

$owner = "cristiano-superacao"
$repo = "bilheteslotofacil"
$baseUrl = "https://api.github.com/repos/$owner/$repo/contents"

$headers = @{
  "Authorization" = "token $Token"
  "Content-Type"  = "application/json"
  "User-Agent"    = "PowerShell"
}

function Upload-FileToGitHub {
  param($LocalPath, $GitHubPath)

  try {
    Write-Host "Enviando: $GitHubPath" -ForegroundColor Yellow

    $content = Get-Content $LocalPath -Raw -Encoding UTF8
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($content)
    $base64 = [Convert]::ToBase64String($bytes)

    $body = @{
      message = "Upload: $GitHubPath"
      content = $base64
    } | ConvertTo-Json

    $url = "$baseUrl/$GitHubPath"
    Invoke-RestMethod -Uri $url -Method PUT -Headers $headers -Body $body

    Write-Host "OK: $GitHubPath" -ForegroundColor Green
    return $true
  }
  catch {
    Write-Host "ERRO: $GitHubPath - $($_.Exception.Message)" -ForegroundColor Red
    return $false
  }
}

Write-Host "Iniciando upload para GitHub..." -ForegroundColor Cyan

$files = @(
  @{Local = "frontend\index.html"; Remote = "frontend/index.html" },
  @{Local = "frontend\css\style.css"; Remote = "frontend/css/style.css" },
  @{Local = "frontend\css\api-styles.css"; Remote = "frontend/css/api-styles.css" },
  @{Local = "frontend\css\strategy-modal.css"; Remote = "frontend/css/strategy-modal.css" },
  @{Local = "frontend\js\script.js"; Remote = "frontend/js/script.js" },
  @{Local = "netlify.toml"; Remote = "netlify.toml" },
  @{Local = "README.md"; Remote = "README.md" }
)

$success = 0
foreach ($file in $files) {
  if (Test-Path $file.Local) {
    if (Upload-FileToGitHub $file.Local $file.Remote) {
      $success++
    }
    Start-Sleep 1
  }
}

Write-Host ""
Write-Host "Upload concluido: $success/$($files.Count) arquivos" -ForegroundColor Green
Write-Host "Repositorio: https://github.com/$owner/$repo" -ForegroundColor Cyan
