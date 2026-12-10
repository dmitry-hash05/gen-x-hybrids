import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse
from api.handlers import handle_get, handle_post


class GenXRequestHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_GET(self):
        parsed = urlparse(self.path)
        handle_get(self, parsed.path)

    def do_POST(self):
        parsed = urlparse(self.path)
        handle_post(self, parsed.path)

    def log_message(self, fmt, *args):
        print(f"[GEN-X NEXUS] {self.address_string()} - {fmt % args}")


def main():
    parser = argparse.ArgumentParser(description="Gen-X Hybrids Intelligence Server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()

    server = ThreadingHTTPServer((args.host, args.port), GenXRequestHandler)
    print(f"GEN-X HYBRIDS // NEXUS-IX Terminal online at http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down NEXUS-IX Terminal.")
        server.server_close()


if __name__ == "__main__":
    main()
