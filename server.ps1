# Servidor HTTP simples para testes
param(
  [int]$Port = 3000,
  [string]$Path = "frontend"
)

Write-Host "Servidor frontend rodando em http://localhost:3001" -ForegroundColor Green
Write-Host "Servindo arquivos de: $Path" -ForegroundColor Blue

try {
  $http = New-Object System.Net.HttpListener
  $http.Prefixes.Add("http://localhost:3001/")
  $http.Start()

  Write-Host "Servidor iniciado! Pressione Ctrl+C para parar." -ForegroundColor Yellow

  while ($http.IsListening) {
    $context = $http.GetContext()
    $request = $context.Request
    $response = $context.Response

    $localPath = $request.Url.LocalPath
    if ($localPath -eq "/") { $localPath = "/index.html" }

    $filePath = Join-Path $Path $localPath.TrimStart('/')

    if (Test-Path $filePath) {
      $content = [System.IO.File]::ReadAllBytes($filePath)
      $response.ContentLength64 = $content.Length
      $response.OutputStream.Write($content, 0, $content.Length)
    }
    else {
      $response.StatusCode = 404
    }

    $response.Close()
  }
}
finally {
  if ($http) { $http.Close() }
}
