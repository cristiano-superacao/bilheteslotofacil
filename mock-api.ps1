# API Mock simplificada
param([int]$Port = 4000)

Write-Host "Iniciando API mock na porta $Port"

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()

Write-Host "API rodando em http://localhost:$Port"

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    # CORS
    $response.Headers.Add("Access-Control-Allow-Origin", "*")
    $response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    $response.Headers.Add("Access-Control-Allow-Headers", "Content-Type")
    $response.ContentType = "application/json"

    $path = $request.Url.AbsolutePath
    Write-Host "$($request.HttpMethod) $path"

    if ($request.HttpMethod -eq "OPTIONS") {
      $response.StatusCode = 200
      $content = "{}"
    }
    elseif ($path -eq "/health") {
      $content = '{"status":"healthy","service":"API Mock"}'
    }
    elseif ($path -eq "/api/estrategias") {
      $content = '{"success":true,"data":{"estrategias":[{"id":1,"nome":"Repetidas","algoritmo":"repetidas"},{"id":2,"nome":"Par/Impar","algoritmo":"par-impar"},{"id":3,"nome":"Atrasados","algoritmo":"atrasados"}]}}'
    }
    elseif ($path -eq "/api/historico") {
      $content = '{"success":true,"data":{"historico":[],"estatisticas":{"totalJogos":0}}}'
    }
    elseif ($path -eq "/api/jogos/gerar") {
      $numeros = 1..25 | Get-Random -Count 15 | Sort-Object
      $content = "{`"success`":true,`"data`":{`"jogo`":{`"numeros`":[$($numeros -join ',')],`"estrategia`":{`"nome`":`"Mock`"}}}}"
    }
    else {
      $response.StatusCode = 404
      $content = '{"error":"Not found"}'
    }

    $buffer = [System.Text.Encoding]::UTF8.GetBytes($content)
    $response.ContentLength64 = $buffer.Length
    $response.OutputStream.Write($buffer, 0, $buffer.Length)
    $response.Close()
  }
}
finally {
  $listener.Close()
  Write-Host "API parada"
}
