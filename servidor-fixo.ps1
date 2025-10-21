# Servidor HTTP Simples - Porta 3000
$Port = 3000
$Directory = "frontend"

Write-Host "Iniciando servidor LotoFacil em http://localhost:$Port" -ForegroundColor Green

try {
  $listener = New-Object System.Net.HttpListener
  $listener.Prefixes.Add("http://localhost:$Port/")
  $listener.Start()

  Write-Host "Servidor ativo! Ctrl+C para parar." -ForegroundColor Yellow

  while ($listener.IsListening) {
    try {
      $context = $listener.GetContext()
      $request = $context.Request
      $response = $context.Response

      $url = $request.Url.LocalPath
      if ($url -eq "/") { $url = "/index.html" }

      $filePath = Join-Path $Directory $url.TrimStart('/')

      if (Test-Path $filePath) {
        try {
          $content = [System.IO.File]::ReadAllBytes($filePath)
          $response.ContentLength64 = $content.Length

          $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
          switch ($ext) {
            ".html" { $response.ContentType = "text/html; charset=utf-8" }
            ".css" { $response.ContentType = "text/css; charset=utf-8" }
            ".js" { $response.ContentType = "application/javascript; charset=utf-8" }
            ".png" { $response.ContentType = "image/png" }
            ".jpg" { $response.ContentType = "image/jpeg" }
            ".jpeg" { $response.ContentType = "image/jpeg" }
            ".gif" { $response.ContentType = "image/gif" }
            ".ico" { $response.ContentType = "image/x-icon" }
            default { $response.ContentType = "application/octet-stream" }
          }

          $response.OutputStream.Write($content, 0, $content.Length)
        }
        catch {
          Write-Host "Erro ao processar arquivo: $_" -ForegroundColor Red
          $response.StatusCode = 500
        }
      }
      else {
        $response.StatusCode = 404
        $error404 = [System.Text.Encoding]::UTF8.GetBytes("404 - Arquivo não encontrado")
        $response.ContentLength64 = $error404.Length
        $response.OutputStream.Write($error404, 0, $error404.Length)
      }

      $response.OutputStream.Close()
    }
    catch {
      Write-Host "Erro na requisição: $_" -ForegroundColor Red
    }
  }
}
catch {
  Write-Host "Erro ao iniciar servidor: $_" -ForegroundColor Red
}
finally {
  if ($listener) {
    $listener.Stop()
    Write-Host "Servidor parado." -ForegroundColor Red
  }
}
