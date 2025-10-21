# Servidor HTTP simples para frontend
$Port = 8080
$Path = "./frontend"

Write-Host "Servidor frontend rodando em http://localhost:$Port" -ForegroundColor Green
Write-Host "Pressione Ctrl+C para parar." -ForegroundColor Yellow

# Usar Python se disponível
if (Get-Command python -ErrorAction SilentlyContinue) {
  Set-Location $Path
  Start-Process python -ArgumentList "-m", "http.server", $Port -NoNewWindow -Wait
}
else {
  Write-Host "Python não encontrado. Instale Python para rodar o servidor." -ForegroundColor Red
}
