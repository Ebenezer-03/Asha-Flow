"""Vercel entry point: serves the FastAPI app. Storage is temporary on serverless."""
import os
import sys
from pathlib import Path

os.environ.setdefault("DB_PATH", "/tmp/asha.db")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

import database  # noqa: E402
from main import app  # noqa: E402,F401

database.init()
