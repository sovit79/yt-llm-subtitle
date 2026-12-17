import json
import os
import sys
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

REQUEST_LOG = os.environ.get("MOCK_LLM_LOG") or os.path.join(tempfile.gettempdir(), "mock_llm_requests.log")


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length)
        auth = self.headers.get("Authorization", "")
        if self.path.rstrip("/") != "/v1/chat/completions":
            self.send_response(404)
            self.end_headers()
            self.wfile.write(b'{"error":{"message":"bad path"}}')
            return
        if auth != "Bearer test-key":
            self.send_response(401)
            self.end_headers()
            self.wfile.write(b'{"error":{"message":"bad auth"}}')
            return
        try:
            body = json.loads(raw.decode("utf-8"))
            user = [m["content"] for m in body["messages"] if m["role"] == "user"][-1]
            lines = json.loads(user)
            out = []
            for item in lines:
                # Short unique Korean text keeps layout tests readable.
                out.append({"i": item["i"], "t": "한국어 번역 " + str(item["i"])})
            content = json.dumps(out, ensure_ascii=False)
            resp = {
                "id": "mock-1",
                "object": "chat.completion",
                "model": body.get("model", "mock"),
                "choices": [{"index": 0, "message": {"role": "assistant", "content": content}, "finish_reason": "stop"}],
            }
            data = json.dumps(resp, ensure_ascii=False).encode("utf-8")
            with open(REQUEST_LOG, "a", encoding="utf-8") as f:
                f.write(json.dumps({"path": self.path, "model": body.get("model"), "lines": len(lines), "first": lines[:1]}, ensure_ascii=False) + "\n")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except Exception as exc:
            self.send_response(500)
            self.end_headers()
            self.wfile.write(json.dumps({"error": {"message": str(exc)}}).encode("utf-8"))

    def log_message(self, fmt, *args):
        sys.stderr.write("[mock-llm] " + (fmt % args) + "\n")


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 9345
    print(f"mock llm listening on {port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
