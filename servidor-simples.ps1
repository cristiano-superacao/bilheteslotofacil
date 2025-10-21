# Servidor HTTP usando .NET HttpListener com correções
Add-Type -AssemblyName System.Net.Http

$Port = 8080
$Directory = "frontend"

Write-Host "=== SERVIDOR LOTOFACIL ===" -ForegroundColor Magenta
Write-Host "Servidor rodando em: http://localhost:$Port" -ForegroundColor Green
Write-Host "Pasta: $Directory" -ForegroundColor Blue
Write-Host "Pressione Ctrl+C para parar" -ForegroundColor Yellow
Write-Host "=========================" -ForegroundColor Magenta

try {
  $listener = New-Object System.Net.HttpListener
  $listener.Prefixes.Add("http://localhost:$Port/")
  $listener.Start()

  Write-Host "✅ Servidor iniciado com sucesso!" -ForegroundColor Green

  while ($listener.IsListening) {
    try {
      $context = $listener.GetContext()
      $request = $context.Request
      $response = $context.Response

      $url = $request.Url.LocalPath
      if ($url -eq "/") { $url = "/index.html" }

      $filePath = Join-Path $Directory $url.TrimStart('/')

      Write-Host "📥 Requisição: $url -> $filePath" -ForegroundColor Cyan

      if (Test-Path $filePath -PathType Leaf) {
        $content = [System.IO.File]::ReadAllBytes($filePath)
        $response.ContentLength64 = $content.Length

        # Definir Content-Type baseado na extensão
        $extension = [System.IO.Path]::GetExtension($filePath).ToLower()
        switch ($extension) {
          ".html" { $response.ContentType = "text/html; charset=utf-8" }
          ".css" { $response.ContentType = "text/css" }
          ".js" { $response.ContentType = "application/javascript" }
          ".json" { $response.ContentType = "application/json" }
          default { $response.ContentType = "application/octet-stream" }
        }

        $response.OutputStream.Write($content, 0, $content.Length)
        Write-Host "✅ Arquivo servido: $filePath" -ForegroundColor Green
      }
      else {
        Write-Host "❌ Arquivo não encontrado: $filePath" -ForegroundColor Red
        $response.StatusCode = 404
        $errorContent = [System.Text.Encoding]::UTF8.GetBytes("404 - Arquivo não encontrado")
        $response.OutputStream.Write($errorContent, 0, $errorContent.Length)
      }

      $response.Close()
    }
    catch {
      Write-Host "❌ Erro na requisição: $($_.Exception.Message)" -ForegroundColor Red
    }
  }
}
catch {
  Write-Host "❌ Erro ao iniciar servidor: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
  if ($listener) {
    $listener.Close()
    Write-Host "🔴 Servidor parado" -ForegroundColor Red
  }
}
