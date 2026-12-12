import http.server, socketserver, sys, os, functools
ROOT = sys.argv[1]
CSP = None
for line in open(os.path.join(ROOT, '_headers'), encoding='utf8'):
    if line.strip().startswith('Content-Security-Policy:'):
        CSP = line.split(':', 1)[1].strip()
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Content-Security-Policy', CSP)
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(self, *a): pass
http.server.SimpleHTTPRequestHandler.extensions_map['.webmanifest'] = 'application/manifest+json'
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(('127.0.0.1', 8765), functools.partial(H, directory=ROOT)) as s:
    s.serve_forever()
