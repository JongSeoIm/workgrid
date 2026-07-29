from __future__ import annotations

import http.client
import json
import tempfile
import threading
import unittest
from pathlib import Path

import server


class WorkGridServerTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.original_data_dir = server.DATA_DIR
        self.original_db_path = server.DB_PATH
        server.DATA_DIR = Path(self.temp_dir.name)
        server.DB_PATH = server.DATA_DIR / "test.sqlite3"
        self.httpd = server.ThreadingHTTPServer(("127.0.0.1", 0), server.PlannerHandler)
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self) -> None:
        self.httpd.shutdown()
        self.httpd.server_close()
        self.thread.join(timeout=2)
        server.DATA_DIR = self.original_data_dir
        server.DB_PATH = self.original_db_path
        self.temp_dir.cleanup()

    def request(self, method: str, path: str, body: object | str | None = None):
        connection = http.client.HTTPConnection("127.0.0.1", self.httpd.server_port, timeout=3)
        headers = {}
        payload = body
        if body is not None and not isinstance(body, str):
            payload = json.dumps(body, ensure_ascii=False).encode("utf-8")
            headers["Content-Type"] = "application/json"
        connection.request(method, path, body=payload, headers=headers)
        response = connection.getresponse()
        data = response.read()
        connection.close()
        return response.status, data

    def test_default_state_is_created(self) -> None:
        status, raw = self.request("GET", "/api/state")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(raw), server.default_state())
        self.assertTrue(server.DB_PATH.exists())

    def test_full_crud_state_round_trip_and_persistence(self) -> None:
        created = {
            "schedules": [{"id": "s1", "title": "회귀 테스트", "date": "2026-07-03"}],
            "projects": [{"id": "p1", "name": "테스트 프로젝트"}],
            "ledgerEntries": [{"id": "l1", "kind": "expense", "amount": 12000}],
            "ledgerBudget": 500000,
            "memo": "초기 메모",
        }
        status, _ = self.request("PUT", "/api/state", created)
        self.assertEqual(status, 200)

        updated = {
            **created,
            "schedules": [{**created["schedules"][0], "title": "수정된 일정"}],
            "projects": [],
            "ledgerEntries": [],
            "memo": "수정된 메모",
        }
        status, _ = self.request("PUT", "/api/state", updated)
        self.assertEqual(status, 200)

        status, raw = self.request("GET", "/api/state")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(raw), updated)
        self.assertEqual(server.load_state(), updated)

    def test_rejects_invalid_or_malformed_state(self) -> None:
        for payload in (
            "not-json",
            [],
            {"schedules": "wrong"},
            {"ledgerBudget": -1},
            {"memo": 123},
        ):
            with self.subTest(payload=payload):
                status, _ = self.request("PUT", "/api/state", payload)
                self.assertEqual(status, 400)

    def test_static_files_and_unknown_routes(self) -> None:
        status, raw = self.request("GET", "/")
        self.assertEqual(status, 200)
        self.assertIn(b"WorkGrid", raw)

        for path in ("/app.js", "/styles.css", "/assets/workgrid-icon.svg"):
            with self.subTest(path=path):
                status, _ = self.request("GET", path)
                self.assertEqual(status, 200)

        status, _ = self.request("GET", "/does-not-exist")
        self.assertEqual(status, 404)

    def test_internal_files_are_not_public(self) -> None:
        for path in (
            "/server.py",
            "/.gitignore",
            "/data/workgrid.sqlite3",
            "/tests/test_server.py",
            "/qa/workgrid-qa.sqlite3",
            "/../server.py",
        ):
            with self.subTest(path=path):
                status, _ = self.request("GET", path)
                self.assertEqual(status, 404)


if __name__ == "__main__":
    unittest.main()
