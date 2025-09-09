#!/usr/bin/env python3

import os
import json
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse
import mimetypes

class PDFServerHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=os.path.dirname(os.path.abspath(__file__)), **kwargs)
    
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()
    
    def do_GET(self):
        parsed_path = urlparse(self.path)
        
        # API endpoint to list PDF files
        if parsed_path.path == '/api/pdfs':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            
            pdf_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pdfs')
            
            # Create pdfs directory if it doesn't exist
            if not os.path.exists(pdf_dir):
                os.makedirs(pdf_dir)
                print(f"Created 'pdfs' directory at: {pdf_dir}")
            
            pdf_files = []
            if os.path.exists(pdf_dir):
                pdf_files = [f for f in os.listdir(pdf_dir) if f.endswith('.pdf')]
            
            self.wfile.write(json.dumps(pdf_files).encode())
            return
        
        # Serve PDF files
        if parsed_path.path.startswith('/pdfs/'):
            file_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), parsed_path.path[1:])
            
            if os.path.exists(file_path) and file_path.endswith('.pdf'):
                self.send_response(200)
                self.send_header('Content-Type', 'application/pdf')
                self.end_headers()
                
                with open(file_path, 'rb') as f:
                    self.wfile.write(f.read())
                return
            else:
                self.send_error(404, 'PDF file not found')
                return
        
        # Serve static files
        super().do_GET()
    
    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

def run_server(port=8000):
    server_address = ('', port)
    
    # Create pdfs directory if it doesn't exist
    pdf_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pdfs')
    if not os.path.exists(pdf_dir):
        os.makedirs(pdf_dir)
        print(f"Created 'pdfs' directory at: {pdf_dir}")
        print("Please place your PDF files in the 'pdfs' directory")
    
    httpd = HTTPServer(server_address, PDFServerHandler)
    
    print(f"PDF Measurement Tool Server")
    print(f"===========================")
    print(f"Server running at http://localhost:{port}")
    print(f"Place PDF files in: {pdf_dir}")
    print(f"Press Ctrl+C to stop the server")
    
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
        httpd.shutdown()

if __name__ == '__main__':
    run_server()