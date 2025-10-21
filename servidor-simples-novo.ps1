# Servidor HTTP Simples para LotoFácil - Porta 9000
param(
    [int]$Port = 9000
)

$Directory = "frontend"
$FullPath = Join-Path (Get-Location) $Directory

Write-Host "🚀 Iniciando Servidor LotoFácil" -ForegroundColor Cyan
Write-Host "📁 Diretório: $FullPath" -ForegroundColor Gray
Write-Host "🌐 URL: http://localhost:$Port" -ForegroundColor Green

# Verificar se diretório existe
if (-not (Test-Path $Directory)) {
    Write-Host "❌ Diretório '$Directory' não encontrado!" -ForegroundColor Red
    exit 1
}

# Verificar se index.html existe
if (-not (Test-Path "$Directory/index.html")) {
    Write-Host "❌ Arquivo 'index.html' não encontrado em '$Directory'!" -ForegroundColor Red
    exit 1
}

try {
    # Criar listener HTTP
    $listener = New-Object System.Net.HttpListener
    $prefix = "http://localhost:$Port/"
    $listener.Prefixes.Add($prefix)

    Write-Host "🔄 Tentando iniciar na porta $Port..." -ForegroundColor Yellow
    $listener.Start()

    Write-Host "✅ Servidor ativo em http://localhost:$Port" -ForegroundColor Green
    Write-Host "🛑 Pressione Ctrl+C para parar" -ForegroundColor Yellow
    Write-Host "----------------------------------------" -ForegroundColor Gray

    while ($listener.IsListening) {
        # Aguardar requisição
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        # Log da requisição
        $timestamp = Get-Date -Format "HH:mm:ss"
        Write-Host "[$timestamp] $($request.HttpMethod) $($request.Url.LocalPath)" -ForegroundColor Cyan

        try {
            # Processar caminho da URL
            $urlPath = $request.Url.LocalPath
            if ($urlPath -eq "/" -or $urlPath -eq "") {
                $urlPath = "/index.html"
            }

            # Remover / inicial
            $urlPath = $urlPath.TrimStart('/')

            # Caminho completo do arquivo
            $filePath = Join-Path $Directory $urlPath

            if (Test-Path $filePath -PathType Leaf) {
                # Arquivo existe - servir conteúdo
                $content = [System.IO.File]::ReadAllBytes($filePath)

                # Definir Content-Type baseado na extensão
                $extension = [System.IO.Path]::GetExtension($filePath).ToLower()
                switch ($extension) {
                    ".html" { $response.ContentType = "text/html; charset=utf-8" }
                    ".css"  { $response.ContentType = "text/css" }
                    ".js"   { $response.ContentType = "application/javascript" }
                    ".json" { $response.ContentType = "application/json" }
                    ".png"  { $response.ContentType = "image/png" }
                    ".jpg"  { $response.ContentType = "image/jpeg" }
                    ".ico"  { $response.ContentType = "image/x-icon" }
                    default { $response.ContentType = "text/plain" }
                }

                $response.ContentLength64 = $content.Length
                $response.StatusCode = 200
                $response.OutputStream.Write($content, 0, $content.Length)

                Write-Host "    ✅ 200 - $filePath" -ForegroundColor Green
            }
            else {
                # Arquivo não encontrado
                $notFound = "404 - Arquivo não encontrado: $urlPath"
                $content = [System.Text.Encoding]::UTF8.GetBytes($notFound)
                $response.ContentType = "text/plain; charset=utf-8"
                $response.ContentLength64 = $content.Length
                $response.StatusCode = 404
                $response.OutputStream.Write($content, 0, $content.Length)

                Write-Host "    ❌ 404 - $urlPath" -ForegroundColor Red
            }
        }
        catch {
            # Erro interno do servidor
            Write-Host "    ⚠️ Erro: $($_.Exception.Message)" -ForegroundColor Red
            $error = "500 - Erro interno do servidor"
            $content = [System.Text.Encoding]::UTF8.GetBytes($error)
            $response.ContentType = "text/plain; charset=utf-8"
            $response.ContentLength64 = $content.Length
            $response.StatusCode = 500
            $response.OutputStream.Write($content, 0, $content.Length)
        }
        finally {
            # Fechar resposta
            $response.OutputStream.Close()
        }
    }
}
catch {
    if ($_.Exception.Message -match "já está sendo usado") {
        Write-Host "❌ Porta $Port já está em uso!" -ForegroundColor Red
        Write-Host "💡 Tente uma porta diferente: .\servidor-simples.ps1 -Port 8080" -ForegroundColor Yellow
    }
    else {
        Write-Host "❌ Erro: $($_.Exception.Message)" -ForegroundColor Red
    }
    exit 1
}
finally {
    if ($listener -and $listener.IsListening) {
        $listener.Stop()
        Write-Host "🛑 Servidor parado." -ForegroundColor Yellow
    }
}
