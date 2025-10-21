#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Servidor HTTP Python para LotoFácil Estratégica
Porta: 3000
"""

import http.server
import socketserver
import os
import mimetypes
import urllib.parse
from pathlib import Path

class LotoFacilHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        # Definir diretório base como 'frontend'
        super().__init__(*args, directory="frontend", **kwargs)

    def guess_type(self, path):
        """Adicionar tipos MIME específicos"""
        mimetype, encoding = mimetypes.guess_type(path)

        # Tipos específicos para o projeto
        if path.endswith('.js'):
            return 'application/javascript', encoding
        elif path.endswith('.css'):
            return 'text/css', encoding
        elif path.endswith('.html'):
            return 'text/html; charset=utf-8', encoding
        elif path.endswith('.json'):
            return 'application/json', encoding

        return mimetype, encoding

    def end_headers(self):
        # Adicionar headers CORS para desenvolvimento local
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def log_message(self, format, *args):
        """Log personalizado"""
        print(f"🌐 {self.address_string()} - {format % args}")

def start_server():
    PORT = 3000

    # Verificar se o diretório frontend existe
    frontend_dir = Path("frontend")
    if not frontend_dir.exists():
        print("❌ Diretório 'frontend' não encontrado!")
        print("Certifique-se de executar este script na pasta raiz do projeto.")
        return

    # Verificar se index.html existe
    index_file = frontend_dir / "index.html"
    if not index_file.exists():
        print("❌ Arquivo 'frontend/index.html' não encontrado!")
        return

    try:
        # Criar servidor
        with socketserver.TCPServer(("", PORT), LotoFacilHandler) as httpd:
            print("🚀 ========================================")
            print("🎲 Servidor LotoFácil Estratégica")
            print("🚀 ========================================")
            print(f"📡 Rodando em: http://localhost:{PORT}")
            print(f"📁 Diretório: {os.path.abspath('frontend')}")
            print("🔄 Para parar o servidor: Ctrl+C")
            print("🚀 ========================================")

            # Iniciar servidor
            httpd.serve_forever()

    except OSError as e:
        if "Address already in use" in str(e):
            print(f"❌ Porta {PORT} já está em uso!")
            print("Tente uma das seguintes opções:")
            print("1. Feche outros servidores rodando na porta 3000")
            print("2. Use uma porta diferente modificando o arquivo")
        else:
            print(f"❌ Erro ao iniciar servidor: {e}")
    except KeyboardInterrupt:
        print("\n🛑 Servidor parado pelo usuário")
    except Exception as e:
        print(f"❌ Erro inesperado: {e}")

if __name__ == "__main__":
    # Mudar para o diretório do script
    script_dir = Path(__file__).parent
    os.chdir(script_dir)

    print("🎯 Iniciando servidor Python para LotoFácil...")
    start_server()
