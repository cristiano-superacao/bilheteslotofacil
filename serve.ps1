# Servidor HTTP simples em PowerShell para testes locais
# Execute: .\serve.ps1

$port = 3000
$path = "frontend"

Write-Host "🚀 Iniciando servidor local..." -ForegroundColor Green
Write-Host "📂 Servindo arquivos de: $path" -ForegroundColor Blue
Write-Host "🌐 URL: http://localhost:$port" -ForegroundColor Cyan
Write-Host "⏹️  Pressione Ctrl+C para parar" -ForegroundColor Yellow
Write-Host ""

# Verificar se a porta está disponível
try {
    $listener = [System.Net.HttpListener]::new()
    $listener.Prefixes.Add("http://localhost:$port/")
    $listener.Start()

    Write-Host "✅ Servidor iniciado com sucesso!" -ForegroundColor Green
    Write-Host "   Abra seu navegador em: http://localhost:$port" -ForegroundColor White
    Write-Host ""

    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        $localPath = $request.Url.LocalPath
        if ($localPath -eq "/") {
            $localPath = "/index.html"
        }

        $filePath = Join-Path $path $localPath.TrimStart('/')

        Write-Host "$(Get-Date -Format 'HH:mm:ss') - $($request.HttpMethod) $localPath" -ForegroundColor Gray

        if (Test-Path $filePath -PathType Leaf) {
            $content = Get-Content $filePath -Raw -Encoding UTF8

            # Determinar content-type
            $extension = [System.IO.Path]::GetExtension($filePath).ToLower()
            switch ($extension) {
                ".html" { $contentType = "text/html; charset=utf-8" }
                ".css"  { $contentType = "text/css; charset=utf-8" }
                ".js"   { $contentType = "application/javascript; charset=utf-8" }
                ".json" { $contentType = "application/json; charset=utf-8" }
                ".png"  { $contentType = "image/png" }
                ".jpg"  { $contentType = "image/jpeg" }
                ".jpeg" { $contentType = "image/jpeg" }
                ".gif"  { $contentType = "image/gif" }
                ".ico"  { $contentType = "image/x-icon" }
                default { $contentType = "text/plain; charset=utf-8" }
            }

            $response.ContentType = $contentType
            $response.StatusCode = 200

            $buffer = [System.Text.Encoding]::UTF8.GetBytes($content)
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
        } else {
            $response.StatusCode = 404
            $notFound = "<!DOCTYPE html><html><head><title>404 - Não Encontrado</title></head><body><h1>404 - Arquivo não encontrado</h1><p>O arquivo solicitado não foi encontrado: $localPath</p></body></html>"
            $buffer = [System.Text.Encoding]::UTF8.GetBytes($notFound)
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
        }

        $response.Close()
    }
} catch {
    Write-Host "❌ Erro ao iniciar servidor: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Message -match "endereço já está em uso") {
        Write-Host "   A porta $port já está em uso. Tente uma porta diferente ou pare o processo que está usando esta porta." -ForegroundColor Yellow
    }
} finally {
    if ($listener) {
        $listener.Close()
        Write-Host ""
        Write-Host "🛑 Servidor parado." -ForegroundColor Red
    }
}
