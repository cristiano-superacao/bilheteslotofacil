# Servidor HTTP Simples - Corrigido
$Port = 3000
$Directory = "frontend"

Write-Host "Iniciando servidor LotoFacil em http://localhost:$Port" -ForegroundColor Green

try {
  $listener = New-Object System.Net.HttpListener
  $listener.Prefixes.Add("http://localhost:$Port/")
  $listener.Start()

  Write-Host "Servidor ativo! Ctrl+C para parar." -ForegroundColor Yellow

  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    $url = $request.Url.LocalPath
    if ($url -eq "/") { $url = "/index.html" }

    $filePath = Join-Path $Directory $url.TrimStart('/')

    if (Test-Path $filePath) {
      $content = [System.IO.File]::ReadAllBytes($filePath)
      $response.ContentLength64 = $content.Length

      $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
      switch ($ext) {
        ".html" { $response.ContentType = "text/html; charset=utf-8" }
        ".css" { $response.ContentType = "text/css" }
        ".js" { $response.ContentType = "application/javascript" }
        default { $response.ContentType = "application/octet-stream" }
      }

      $response.OutputStream.Write($content, 0, $content.Length)
    }
    else {
      $response.StatusCode = 404
    }

    $response.Close()
  }
}
catch {
  Write-Host "Erro: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
  if ($listener) { $listener.Close() }
}
