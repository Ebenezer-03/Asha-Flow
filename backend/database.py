"""SQLite register (stdlib) with CSV export."""
import csv, io, json, os, sqlite3
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path

from triage import triage

IST = timezone(timedelta(hours=5, minutes=30))
FIELDS = ["patient_name", "ward_or_village", "pregnancy_month", "trimester", "weight_kg", "hemoglobin_g_dl",
          "bp_systolic", "bp_diastolic", "ifa_tablets", "next_visit_date", "symptoms", "transcript"]
COLUMNS = ["id", "created_at", *FIELDS[:-1], "risk_level", "transcript"]
SEED = [  # fictional demo data
    ["Meena Kumari", "Ward 3", 5, "T2", 50.0, 11.2, 116, 74, 30, "18 December", [], "Seed record"],
    ["Selvi Murugan", "Ward 6", 7, "T3", 58.0, 9.4, 122, 80, 60, "10 December", ["fatigue"], "Seed record"],
]


def db_path() -> str:
    return os.getenv("DB_PATH", str(Path(__file__).parent / "data" / "asha.db"))


def connect():
    con = sqlite3.connect(db_path())
    con.row_factory = sqlite3.Row
    return closing(con)


def init():
    Path(db_path()).parent.mkdir(parents=True, exist_ok=True)
    with connect() as con:
        fresh = not con.execute("SELECT 1 FROM sqlite_master WHERE name='records'").fetchone()
        types = {"id": "INTEGER PRIMARY KEY AUTOINCREMENT", "weight_kg": "REAL", "hemoglobin_g_dl": "REAL",
                 "pregnancy_month": "INTEGER", "bp_systolic": "INTEGER", "bp_diastolic": "INTEGER",
                 "ifa_tablets": "INTEGER"}
        cols = ", ".join(c + " " + types.get(c, "TEXT") for c in COLUMNS)
        con.execute(f"CREATE TABLE IF NOT EXISTS records ({cols})")
        con.commit()
    if fresh:
        for row in SEED:
            insert(dict(zip(FIELDS, row)))


def _row(r) -> dict:
    return {**dict(r), "symptoms": json.loads(r["symptoms"] or "[]")}


def insert(rec: dict) -> dict:
    data = {k: rec.get(k) for k in FIELDS}
    data["symptoms"] = json.dumps(data["symptoms"] or [])
    data["created_at"] = datetime.now(IST).isoformat(timespec="seconds")
    data["risk_level"] = triage(rec)[0]  # always computed server-side
    with connect() as con:
        cur = con.execute(f"INSERT INTO records ({','.join(data)}) VALUES ({','.join('?' * len(data))})",
                          list(data.values()))
        con.commit()
        return _row(con.execute("SELECT * FROM records WHERE id=?", [cur.lastrowid]).fetchone())


def all_records() -> list[dict]:
    with connect() as con:
        return [_row(r) for r in con.execute("SELECT * FROM records ORDER BY id DESC")]


def delete(rid: int) -> bool:
    with connect() as con:
        n = con.execute("DELETE FROM records WHERE id=?", [rid]).rowcount
        con.commit()
        return n > 0


def _safe(v):
    if isinstance(v, list):
        v = "; ".join(v)
    # neutralise spreadsheet formula injection
    return "'" + v if isinstance(v, str) and v.startswith(("=", "+", "-", "@", "\t", "\r")) else v


def to_csv() -> str:
    out = io.StringIO()
    w = csv.writer(out)  # default dialect: CRLF, RFC 4180 quoting
    w.writerow(COLUMNS)
    w.writerows([_safe(r[c]) for c in COLUMNS] for r in all_records())
    return "﻿" + out.getvalue()  # BOM so Excel reads Indic text
