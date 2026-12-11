"""Exposes the functions of a student's Python module over HTTP so hidden tests can call them.

usage: python rpc.py solution      (PORT from env)
"""
import asyncio
import importlib
import inspect
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

sys.path.insert(0, os.getcwd())
name = sys.argv[1] if len(sys.argv) > 1 else "solution"
try:
    mod = importlib.import_module(name)
except BaseException as exc:  # noqa: BLE001
    import traceback

    traceback.print_exc()
    sys.stderr.write(f"Could not import {name}: {exc}\n")
    sys.exit(2)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):  # silence
        pass

    def _send(self, obj, code=200):
        raw = json.dumps(obj, default=str).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        self._send({"exports": [n for n in dir(mod) if not n.startswith("_")]})

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(length) or b"{}")
        if not self.path.startswith("/call/"):
            return self._send({"error": "no such route"}, 404)
        fn = getattr(mod, self.path[len("/call/"):], None)
        if not callable(fn):
            return self._send({"missing": True, "error": f"{self.path[6:]} is not defined as a function in {name}.py"})
        try:
            out = fn(*body.get("args", []), **body.get("kwargs", {}))
            if inspect.isawaitable(out):
                out = asyncio.run(out)
            self._send({"result": out})
        except BaseException as exc:  # noqa: BLE001
            self._send({"error": str(exc), "type": type(exc).__name__})


HTTPServer(("127.0.0.1", int(os.environ["PORT"])), Handler).serve_forever()
