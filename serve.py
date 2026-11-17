"""Optional local-only HTTP server. Directly opening index.html also works."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

ROOT = Path(__file__).resolve().parent
URL = "http://127.0.0.1:8080"
handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))

if __name__ == "__main__":
    try:
        with ThreadingHTTPServer(("127.0.0.1", 8080), handler) as server:
            print(f"Trinergy local demo: {URL}", flush=True)
            print("Press Ctrl+C to stop. The original server is never contacted.", flush=True)
            webbrowser.open(URL)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                print("\nLocal demo server stopped.")
    except OSError as error:
        raise SystemExit(f"Could not start on port 8080: {error}. Open index.html directly instead.")
