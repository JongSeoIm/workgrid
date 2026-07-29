from __future__ import annotations

import argparse
import json
import mimetypes
import sqlite3
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse


BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "workgrid.sqlite3"
MAX_STATE_BYTES = 10 * 1024 * 1024
PUBLIC_FILES = {
    "/index.html": BASE_DIR / "index.html",
    "/app.js": BASE_DIR / "app.js",
    "/styles.css": BASE_DIR / "styles.css",
    "/assets/workgrid-icon.svg": BASE_DIR / "assets" / "workgrid-icon.svg",
}


def default_state() -> dict:
    return {
        "schedules": [],
        "projects": [],
        "ledgerEntries": [],
        "ledgerBudget": 0,
        "memo": "",
    }


def validate_state(state: object) -> dict:
    if not isinstance(state, dict):
        raise ValueError("State must be a JSON object")

    for key in ("schedules", "projects", "ledgerEntries"):
        if not isinstance(state.get(key, []), list):
            raise ValueError(f"{key} must be an array")

    budget = state.get("ledgerBudget", 0)
    if not isinstance(budget, (int, float)) or isinstance(budget, bool) or budget < 0:
        raise ValueError("ledgerBudget must be a non-negative number")

    memo = state.get("memo", "")
    if not isinstance(memo, str):
        raise ValueError("memo must be a string")

    return {
        "schedules": state.get("schedules", []),
        "projects": state.get("projects", []),
        "ledgerEntries": state.get("ledgerEntries", []),
        "ledgerBudget": budget,
        "memo": memo,
    }


def connect() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS app_state (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    conn.commit()
    return conn


def load_state() -> dict:
    with closing(connect()) as conn:
        row = conn.execute("SELECT value FROM app_state WHERE key = 'main'").fetchone()

    if not row:
        state = default_state()
        save_state(state)
        return state

    try:
        data = json.loads(row[0])
    except json.JSONDecodeError:
        data = default_state()

    try:
        return validate_state(data)
    except ValueError:
        return default_state()


def save_state(state: dict) -> None:
    cleaned = validate_state(state)
    payload = json.dumps(cleaned, ensure_ascii=False)
    with closing(connect()) as conn:
        conn.execute(
            """
            INSERT INTO app_state (key, value, updated_at)
            VALUES ('main', ?, CURRENT_TIMESTAMP)
            ON CONFLICT(key) DO UPDATE SET
                value = excluded.value,
                updated_at = CURRENT_TIMESTAMP
            """,
            (payload,),
        )
        conn.commit()


class PlannerHandler(BaseHTTPRequestHandler):
    server_version = "WorkGridPlanner/1.0"

    def do_GET(self) -> None:
        path = unquote(urlparse(self.path).path)
        if path == "/api/state":
            self.send_json(load_state())
            return

        if path == "/":
            path = "/index.html"

        self.serve_file(path)

    def do_PUT(self) -> None:
        path = unquote(urlparse(self.path).path)
        if path != "/api/state":
            self.send_error(404)
            return

        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > MAX_STATE_BYTES:
            self.send_error(413, "Invalid state size")
            return
        raw = self.rfile.read(length)
        try:
            payload = json.loads(raw.decode("utf-8"))
            save_state(payload)
        except (json.JSONDecodeError, UnicodeDecodeError, ValueError):
            self.send_error(400, "Invalid JSON")
            return
        self.send_json({"ok": True})

    def serve_file(self, path: str) -> None:
        file_path = PUBLIC_FILES.get(path)
        if file_path is None or not file_path.is_file():
            self.send_error(404)
            return

        content_type = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
        data = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def send_json(self, payload: dict) -> None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format: str, *args: object) -> None:
        return


def main() -> int:
    global DATA_DIR, DB_PATH
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=5055)
    parser.add_argument("--db", type=Path, help="Use a separate SQLite database file")
    args = parser.parse_args()

    if args.db:
        DB_PATH = args.db.resolve()
        DATA_DIR = DB_PATH.parent

    load_state()
    server = ThreadingHTTPServer((args.host, args.port), PlannerHandler)
    print(f"WorkGrid Planner running at http://{args.host}:{args.port}")
    server.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
