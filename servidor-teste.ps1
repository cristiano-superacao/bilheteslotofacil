# Servidor HTTP simples para teste
$port = 8080
$url = "http://localhost:$port/"

# Verificar se a porta está disponível
try {
  $listener = New-Object System.Net.HttpListener
  $listener.Prefixes.Add($url)
  $listener.Start()
  Write-Host "🌐 Servidor iniciado em: $url" -ForegroundColor Green
  Write-Host "📁 Servindo arquivos de: $(Get-Location)\frontend" -ForegroundColor Yellow
  Write-Host "⏹️  Pressione Ctrl+C para parar" -ForegroundColor Red

  # Abrir navegador
  Start-Process $url

  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    $path = $request.Url.LocalPath
    if ($path -eq '/') { $path = '/index.html' }

    $filePath = Join-Path "frontend" $path.TrimStart('/')

    Write-Host "📄 $($request.HttpMethod) $path" -ForegroundColor Cyan

    if (Test-Path $filePath) {
      $content = Get-Content $filePath -Raw -Encoding UTF8
      $bytes = [System.Text.Encoding]::UTF8.GetBytes($content)

      # Definir Content-Type
      $ext = [System.IO.Path]::GetExtension($filePath)
      switch ($ext) {
        '.html' { $response.ContentType = 'text/html; charset=utf-8' }
        '.css' { $response.ContentType = 'text/css' }
        '.js' { $response.ContentType = 'application/javascript' }
        '.json' { $response.ContentType = 'application/json' }
        default { $response.ContentType = 'text/plain' }
      }

      $response.ContentLength64 = $bytes.Length
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
      $response.StatusCode = 200
    }
    else {
      $response.StatusCode = 404
      $errorBytes = [System.Text.Encoding]::UTF8.GetBytes("404 - Arquivo não encontrado: $path")
      $response.OutputStream.Write($errorBytes, 0, $errorBytes.Length)
    }

    $response.OutputStream.Close()
  }

  $listener.Stop()
}
catch {
  Write-Host "❌ Erro: $_" -ForegroundColor Red
}
