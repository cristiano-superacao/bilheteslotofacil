# Simulador da API para testes locais sem Node.js
param(
  [int]$Port = 4000
)

Write-Host "🔧 Iniciando simulador da API LotoFacil em http://localhost:$Port" -ForegroundColor Green

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()

Write-Host "✅ API simulada rodando! Endpoints disponíveis:" -ForegroundColor Green
Write-Host "   GET  /api/estrategias" -ForegroundColor Cyan
Write-Host "   GET  /api/historico" -ForegroundColor Cyan
Write-Host "   POST /api/jogos/gerar" -ForegroundColor Cyan
Write-Host "   GET  /health" -ForegroundColor Cyan
Write-Host ""
Write-Host "Pressione Ctrl+C para parar o servidor." -ForegroundColor Yellow

function Get-MockEstrategias {
  return @{
    success = $true
    data    = @{
      estrategias = @(
        @{
          id           = 1
          nome         = "Poder das Repetidas"
          algoritmo    = "repetidas"
          descricao    = "Analisa números que se repetem nos últimos sorteios"
          estatisticas = @{
            vezesUsada      = 45
            mediaAcertos    = 11.2
            melhorResultado = 14
            roi             = 5.3
          }
        },
        @{
          id           = 2
          nome         = "Equilíbrio Par/Ímpar"
          algoritmo    = "par-impar"
          descricao    = "Equilibra números pares e ímpares baseado em padrões"
          estatisticas = @{
            vezesUsada      = 38
            mediaAcertos    = 10.8
            melhorResultado = 13
            roi             = 2.1
          }
        },
        @{
          id           = 3
          nome         = "Números Atrasados"
          algoritmo    = "atrasados"
          descricao    = "Identifica números que não saem há muito tempo"
          estatisticas = @{
            vezesUsada      = 52
            mediaAcertos    = 11.5
            melhorResultado = 15
            roi             = 8.7
          }
        },
        @{
          id           = 4
          nome         = "Sequências Inteligentes"
          algoritmo    = "sequencias"
          descricao    = "Detecta padrões de sequências numéricas"
          estatisticas = @{
            vezesUsada      = 29
            mediaAcertos    = 10.3
            melhorResultado = 12
            roi             = 1.2
          }
        },
        @{
          id           = 5
          nome         = "Análise por Colunas"
          algoritmo    = "colunas"
          descricao    = "Distribui números pelas colunas do volante"
          estatisticas = @{
            vezesUsada      = 33
            mediaAcertos    = 10.9
            melhorResultado = 13
            roi             = 3.5
          }
        }
      )
      total       = 5
    }
  } | ConvertTo-Json -Depth 4
}

function Get-MockHistorico {
  return @{
    success = $true
    data    = @{
      historico    = @(
        @{
          id           = 1
          data         = "2025-10-20"
          estrategia   = @{
            nome      = "Números Atrasados"
            algoritmo = "atrasados"
          }
          numeros      = @(1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 2, 4)
          investimento = 3.00
          acertos      = 11
          premio       = 5.00
          status       = "conferido"
        },
        @{
          id           = 2
          data         = "2025-10-19"
          estrategia   = @{
            nome      = "Poder das Repetidas"
            algoritmo = "repetidas"
          }
          numeros      = @(2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 1, 3, 5)
          investimento = 3.00
          acertos      = 12
          premio       = 10.00
          status       = "conferido"
        }
      )
      estatisticas = @{
        totalJogos     = 25
        totalInvestido = 75.00
        totalGanhos    = 85.50
        mediaAcertos   = 10.8
        melhorAcerto   = 13
        roi            = 14.0
      }
    }
  } | ConvertTo-Json -Depth 4
}

function Get-MockJogo {
  $numeros = @()
  while ($numeros.Count -lt 15) {
    $num = Get-Random -Minimum 1 -Maximum 26
    if ($numeros -notcontains $num) {
      $numeros += $num
    }
  }
  $numeros = $numeros | Sort-Object

  return @{
    success = $true
    data    = @{
      jogo = @{
        id              = (Get-Random -Maximum 9999)
        numeros         = $numeros
        estrategia      = @{
          nome      = "Simulação Local"
          algoritmo = "mock"
        }
        dataGeracao     = (Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ")
        investimento    = 3.00
        previsaoAcertos = (Get-Random -Minimum 8 -Maximum 13)
      }
    }
    message = "Jogo gerado com sucesso (modo simulação)"
  } | ConvertTo-Json -Depth 4
}

function Get-Health {
  return @{
    status    = "healthy"
    service   = "LotoFacil API (Simulator)"
    version   = "1.0.0-mock"
    timestamp = (Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ")
    uptime    = "0h 0m 1s"
    database  = @{
      status  = "simulated"
      message = "Mock database connection"
    }
  } | ConvertTo-Json -Depth 3
}

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    # Configurar CORS
    $response.Headers.Add("Access-Control-Allow-Origin", "*")
    $response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
    $response.Headers.Add("Access-Control-Allow-Headers", "Content-Type, Authorization")
    $response.ContentType = "application/json; charset=utf-8"

    $method = $request.HttpMethod
    $path = $request.Url.AbsolutePath

    Write-Host "$(Get-Date -Format 'HH:mm:ss') $method $path" -ForegroundColor Gray

    $responseContent = ""

    # Tratar requisições OPTIONS (CORS preflight)
    if ($method -eq "OPTIONS") {
      $response.StatusCode = 200
      $responseContent = "{}"
    }
    # Rotas da API
    elseif ($path -eq "/health") {
      $responseContent = Get-Health
    }
    elseif ($path -eq "/api/estrategias") {
      $responseContent = Get-MockEstrategias
    }
    elseif ($path -eq "/api/historico") {
      $responseContent = Get-MockHistorico
    }
    elseif ($path -eq "/api/jogos/gerar" -and $method -eq "POST") {
      $responseContent = Get-MockJogo
    }
    elseif ($path -eq "/api") {
      $responseContent = @{
        name        = "LotoFácil API (Simulator)"
        version     = "1.0.0-mock"
        description = "API simulada para testes locais"
        endpoints   = @{
          estrategias = "/api/estrategias"
          historico   = "/api/historico"
          jogos       = "/api/jogos/gerar"
          health      = "/health"
        }
      } | ConvertTo-Json -Depth 3
    }
    else {
      $response.StatusCode = 404
      $responseContent = @{
        error  = "Endpoint não encontrado"
        path   = $path
        method = $method
      } | ConvertTo-Json
    }

    $buffer = [System.Text.Encoding]::UTF8.GetBytes($responseContent)
    $response.ContentLength64 = $buffer.Length
    $response.OutputStream.Write($buffer, 0, $buffer.Length)
    $response.Close()
  }
}
catch {
  Write-Host "❌ Erro: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
  if ($listener) {
    $listener.Close()
    Write-Host ""
    Write-Host "🛑 Servidor da API parado." -ForegroundColor Red
  }
}
