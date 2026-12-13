"""Dev server for Bloom: serves the project root with no-cache headers.
Usage: python dev/serve.py [port]   (default 8642)"""
import http.server, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8642

class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript', '.mjs': 'text/javascript',
        '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
    }
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(self, fmt, *args):
        pass
    # Dev-only: POST /__save/<name> writes the body to dev/audit/out/<name> (used by dev/audit.html).
    def do_POST(self):
        import re
        m = re.fullmatch(r'/__save/([A-Za-z0-9_.-]{1,80})', self.path)
        if not m or m.group(1).startswith('.'):
            self.send_error(404); return
        n = int(self.headers.get('Content-Length') or 0)
        if n > 20_000_000:
            self.send_error(413); return
        out = os.path.join(ROOT, 'dev', 'audit', 'out')
        os.makedirs(out, exist_ok=True)
        with open(os.path.join(out, m.group(1)), 'wb') as f:
            f.write(self.rfile.read(n))
        self.send_response(204); self.end_headers()

if __name__ == '__main__':
    print(f'Bloom dev server: http://localhost:{PORT}', flush=True)
    http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
