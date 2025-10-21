# Servidor HTTP PowerShell robusto para LotoFácil
param(
  [int]$Port = 8080
)

# Função para ler arquivo com retry
function Read-FileWithRetry {
  param(
    [string]$FilePath,
    [int]$MaxRetries = 3,
    [int]$DelayMs = 100
  )

  for ($i = 0; $i -lt $MaxRetries; $i++) {
    try {
      return [System.IO.File]::ReadAllBytes($FilePath)
    }
    catch {
      if ($i -eq ($MaxRetries - 1)) {
        Write-Host "Erro ao ler arquivo $FilePath após $MaxRetries tentativas: $($_.Exception.Message)" -ForegroundColor Red
        return $null
      }
      Start-Sleep -Milliseconds $DelayMs
    }
  }
}

# Função para obter tipo MIME
function Get-ContentType {
  param([string]$Extension)

  $mimeTypes = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.gif'  = 'image/gif'
    '.ico'  = 'image/x-icon'
    '.svg'  = 'image/svg+xml'
    '.txt'  = 'text/plain; charset=utf-8'
  }

  return $mimeTypes[$Extension] -or 'application/octet-stream'
}

try {
  # Criar listener HTTP
  $listener = New-Object System.Net.HttpListener
  $listener.Prefixes.Add("http://localhost:$Port/")
  $listener.Start()

  Write-Host "Servidor LotoFácil ROBUSTO iniciado em http://localhost:$Port" -ForegroundColor Green
  Write-Host "Pressione Ctrl+C para parar o servidor" -ForegroundColor Yellow

  $baseDir = Split-Path -Parent $MyInvocation.MyCommand.Path
  $frontendDir = Join-Path $baseDir "frontend"

  while ($listener.IsListening) {
    try {
      # Aguardar requisição
      $context = $listener.GetContext()
      $request = $context.Request
      $response = $context.Response

      # Log da requisição
      Write-Host "$(Get-Date -Format 'HH:mm:ss') - $($request.HttpMethod) $($request.Url.LocalPath)" -ForegroundColor Cyan

      # Determinar caminho do arquivo
      $urlPath = $request.Url.LocalPath
      if ($urlPath -eq "/" -or $urlPath -eq "") {
        $urlPath = "/index.html"
      }

      $filePath = Join-Path $frontendDir $urlPath.TrimStart('/')
      $filePath = $filePath -replace '/', '\'

      # Verificar se arquivo existe
      if (Test-Path $filePath -PathType Leaf) {
        # Ler arquivo com retry
        $fileBytes = Read-FileWithRetry -FilePath $filePath

        if ($fileBytes -ne $null) {
          # Configurar resposta
          $extension = [System.IO.Path]::GetExtension($filePath).ToLower()
          $contentType = Get-ContentType $extension

          $response.ContentType = $contentType
          $response.ContentLength64 = $fileBytes.Length
          $response.StatusCode = 200

          # Enviar arquivo
          $response.OutputStream.Write($fileBytes, 0, $fileBytes.Length)
          Write-Host "  → Arquivo servido: $filePath ($($fileBytes.Length) bytes)" -ForegroundColor Green
        }
        else {
          # Erro ao ler arquivo
          $response.StatusCode = 500
          $errorBytes = [System.Text.Encoding]::UTF8.GetBytes("Erro interno do servidor - não foi possível ler o arquivo")
          $response.OutputStream.Write($errorBytes, 0, $errorBytes.Length)
          Write-Host "  → Erro 500: Falha ao ler arquivo $filePath" -ForegroundColor Red
        }
      }
      else {
        # Arquivo não encontrado
        $response.StatusCode = 404
        $errorBytes = [System.Text.Encoding]::UTF8.GetBytes("Arquivo não encontrado: $urlPath")
        $response.OutputStream.Write($errorBytes, 0, $errorBytes.Length)
        Write-Host "  → Erro 404: Arquivo não encontrado $filePath" -ForegroundColor Yellow
      }

      # Fechar resposta
      $response.OutputStream.Close()
    }
    catch {
      Write-Host "Erro ao processar requisição: $($_.Exception.Message)" -ForegroundColor Red
      try {
        $response.StatusCode = 500
        $response.OutputStream.Close()
      }
      catch {
        # Ignore errors when closing response
      }
    }
  }
}
catch {
  Write-Host "Erro fatal do servidor: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
  if ($listener -and $listener.IsListening) {
    $listener.Stop()
    Write-Host "Servidor parado." -ForegroundColor Yellow
  }
}
