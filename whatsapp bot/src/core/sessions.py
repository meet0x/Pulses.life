import json
import os
import sqlite3
from datetime import datetime, timedelta, timezone
from src.config import config

DEFAULT_TTL_SECONDS = 1800  # 30 minutes — DPDPA 2023 session-scoped retention


class SessionManager:
    def __init__(self, db_path: str = config.DB_PATH, ttl_seconds: int | None = None):
        self.db_path = db_path
        env_ttl = os.getenv("SESSION_TTL_SECONDS")
        parsed_ttl = int(env_ttl) if env_ttl and env_ttl.isdigit() else DEFAULT_TTL_SECONDS
        self.ttl_seconds = ttl_seconds if ttl_seconds is not None else max(60, parsed_ttl)
        self._init_db()

    def _init_db(self):
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS sessions (
                    user_id TEXT PRIMARY KEY,
                    data TEXT,
                    last_updated TEXT
                )
            """)
            self._purge_expired(conn)

    def _purge_expired(self, conn: sqlite3.Connection):
        cutoff = (datetime.now(timezone.utc) - timedelta(seconds=self.ttl_seconds)).isoformat()
        conn.execute("DELETE FROM sessions WHERE last_updated < ?", (cutoff,))

    def get_session(self, user_id: str) -> dict:
        with sqlite3.connect(self.db_path) as conn:
            self._purge_expired(conn)
            cursor = conn.execute("SELECT data FROM sessions WHERE user_id = ?", (user_id,))
            row = cursor.fetchone()
            if row:
                return json.loads(row[0])

            default_data = {
                "step": "welcome",
                "language": "en",
                "symptom": None,
            }
            self.save_session(user_id, default_data)
            return default_data

    def save_session(self, user_id: str, data: dict):
        now_iso = datetime.now(timezone.utc).isoformat()
        with sqlite3.connect(self.db_path) as conn:
            self._purge_expired(conn)
            conn.execute(
                """
                INSERT OR REPLACE INTO sessions (user_id, data, last_updated)
                VALUES (?, ?, ?)
                """,
                (user_id, json.dumps(data), now_iso),
            )

    def reset_session(self, user_id: str):
        default_data = {
            "step": "welcome",
            "language": "en",
            "symptom": None,
        }
        self.save_session(user_id, default_data)
        return default_data


session_manager = SessionManager()
