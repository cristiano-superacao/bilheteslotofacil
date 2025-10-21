#!/usr/bin/env python3
import http.server
import socketserver
import os

PORT = 3002
DIRECTORY = "frontend"

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    print(f"Servidor rodando em http://localhost:{PORT}")
    print(f"Servindo arquivos de: {DIRECTORY}")
    httpd.serve_forever()
