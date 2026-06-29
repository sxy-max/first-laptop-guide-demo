import os
import re
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class RangeRequestHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".m4a": "audio/mp4",
        ".mp3": "audio/mpeg",
    }

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_HEAD(self):
        self._serve_range(head_only=True)

    def do_GET(self):
        self._serve_range(head_only=False)

    def _serve_range(self, head_only=False):
        path = self.translate_path(self.path)
        if not os.path.isfile(path):
            return super().do_HEAD() if head_only else super().do_GET()

        file_size = os.path.getsize(path)
        range_header = self.headers.get("Range")
        if not range_header:
            return super().do_HEAD() if head_only else super().do_GET()

        match = re.match(r"bytes=(\d*)-(\d*)", range_header)
        if not match:
            self.send_error(416, "Invalid Range")
            return None

        start_raw, end_raw = match.groups()
        if start_raw == "" and end_raw == "":
            self.send_error(416, "Invalid Range")
            return None

        if start_raw == "":
            length = int(end_raw)
            start = max(0, file_size - length)
            end = file_size - 1
        else:
            start = int(start_raw)
            end = int(end_raw) if end_raw else file_size - 1

        if start >= file_size or end < start:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{file_size}")
            self.end_headers()
            return None

        end = min(end, file_size - 1)
        content_length = end - start + 1

        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Length", str(content_length))
        self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
        self.end_headers()

        if head_only:
            return None

        with open(path, "rb") as file:
            file.seek(start)
            remaining = content_length
            while remaining > 0:
                chunk = file.read(min(1024 * 256, remaining))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)
        return None


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
    server = ThreadingHTTPServer(("localhost", port), RangeRequestHandler)
    print(f"Serving with byte-range support at http://localhost:{port}")
    server.serve_forever()


if __name__ == "__main__":
    main()
