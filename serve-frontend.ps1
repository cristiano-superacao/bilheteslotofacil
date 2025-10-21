# Servidor HTTP simples para LotoFácil Frontend
param(
  [int]$Port = 3001
)

$frontendPath = Join-Path $PSScriptRoot "frontend"

if (-not (Test-Path $frontendPath)) {
  Write-Host "Pasta frontend não encontrada: $frontendPath" -ForegroundColor Red
  exit 1
}

try {
  $http = New-Object System.Net.HttpListener
  $prefix = "http://localhost:$Port/"
  $http.Prefixes.Add($prefix)
  $http.Start()

  Write-Host "Servidor frontend iniciado em $prefix" -ForegroundColor Green
  Write-Host "Pasta servindo: $frontendPath" -ForegroundColor Cyan
  Write-Host "Pressione Ctrl+C para parar o servidor" -ForegroundColor Yellow

  while ($http.IsListening) {
    $context = $http.GetContext()
    $request = $context.Request
    $response = $context.Response

    # Determinar arquivo solicitado
    $requestedFile = $request.Url.LocalPath
    if ($requestedFile -eq "/") {
      $requestedFile = "/index.html"
    }

    $filePath = Join-Path $frontendPath $requestedFile.TrimStart('/')

    Write-Host "$(Get-Date -Format 'HH:mm:ss') - $($request.HttpMethod) $($request.Url.LocalPath)" -ForegroundColor Gray

    if (Test-Path $filePath -PathType Leaf) {
      try {
        # Definir Content-Type baseado na extensão
        $extension = [System.IO.Path]::GetExtension($filePath).ToLower()
        $contentType = switch ($extension) {
          ".html" { "text/html; charset=utf-8" }
          ".css" { "text/css; charset=utf-8" }
          ".js" { "application/javascript; charset=utf-8" }
          ".json" { "application/json; charset=utf-8" }
          ".png" { "image/png" }
          ".jpg" { "image/jpeg" }
          ".ico" { "image/x-icon" }
          default { "text/plain; charset=utf-8" }
        }

        $content = Get-Content -Path $filePath -Raw -Encoding UTF8
        $buffer = [System.Text.Encoding]::UTF8.GetBytes($content)

        $response.ContentType = $contentType
        $response.ContentLength64 = $buffer.Length
        $response.StatusCode = 200
        $response.OutputStream.Write($buffer, 0, $buffer.Length)
      }
      catch {
        Write-Host "Erro ao servir arquivo: $_" -ForegroundColor Red
        $response.StatusCode = 500
      }
    }
    else {
      # Arquivo não encontrado
      $notFoundHtml = "<html><body><h1>404 - Arquivo não encontrado</h1><p>$requestedFile</p></body></html>"
      $buffer = [System.Text.Encoding]::UTF8.GetBytes($notFoundHtml)
      $response.ContentType = "text/html; charset=utf-8"
      $response.ContentLength64 = $buffer.Length
      $response.StatusCode = 404
      $response.OutputStream.Write($buffer, 0, $buffer.Length)
    }

    $response.Close()
  }
}
catch [System.Net.HttpListenerException] {
  if ($_.Exception.ErrorCode -eq 5) {
    Write-Host "Erro: Acesso negado. Execute como Administrador ou use uma porta > 1024" -ForegroundColor Red
  }
  else {
    Write-Host "Erro do HttpListener: $($_.Exception.Message)" -ForegroundColor Red
  }
}
catch {
  Write-Host "Erro geral: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
  if ($http -and $http.IsListening) {
    $http.Stop()
    $http.Close()
    Write-Host "Servidor parado." -ForegroundColor Yellow
  }
}
