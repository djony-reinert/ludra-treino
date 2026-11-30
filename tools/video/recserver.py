# Recording server for the docs videos (see tools/video/README.md): serves dist/ and the recorder
# script, and saves the JPEG frames the page posts into tools/video/frames/<video>/.
import http.server, socketserver, os, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, "..", "..", "dist")
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=DIST, **k)
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-store"); super().end_headers()
    def do_GET(self):
        if self.path.startswith("/__rec.js"):
            data = open(os.path.join(HERE, "rec.js"), "rb").read()
            self.send_response(200); self.send_header("Content-Type", "text/javascript"); self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data); return
        return super().do_GET()
    def do_POST(self):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        d = os.path.join(HERE, "frames", os.path.basename(q["d"][0])); os.makedirs(d, exist_ok=True)
        n = int(self.headers["Content-Length"]); body = self.rfile.read(n)
        open(os.path.join(d, os.path.basename(q["i"][0]) + ".jpg"), "wb").write(body)
        self.send_response(204); self.end_headers()
class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True
print("Gravador em http://127.0.0.1:8766/index.html")
S(("127.0.0.1", 8766), H).serve_forever()
