from contextlib import asynccontextmanager
from datetime import datetime
from typing import Literal

from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import database as db
from parser import parse
from triage import readback, triage


@asynccontextmanager
async def lifespan(_):
    db.init()
    yield


app = FastAPI(title="ASHA-Flow API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000", "http://localhost:5173"],
                   allow_methods=["*"], allow_headers=["*"])


class ExtractIn(BaseModel):
    transcript: str = Field(min_length=1, max_length=4000)
    language: Literal["hi-IN", "ta-IN", "en-IN"] = "en-IN"


class RecordIn(BaseModel):
    patient_name: str = Field(min_length=1, max_length=80)
    ward_or_village: str | None = Field(None, max_length=80)
    pregnancy_month: int | None = Field(None, ge=1, le=9)
    trimester: Literal["T1", "T2", "T3"] | None = None
    weight_kg: float | None = Field(None, ge=25, le=200)
    hemoglobin_g_dl: float | None = Field(None, ge=2, le=20)
    bp_systolic: int | None = Field(None, ge=60, le=260)
    bp_diastolic: int | None = Field(None, ge=30, le=180)
    ifa_tablets: int | None = Field(None, ge=0, le=400)
    next_visit_date: str | None = Field(None, max_length=40)
    symptoms: list[str] = []
    transcript: str = Field("", max_length=4000)


@app.get("/api/health")
def health():
    return {"status": "ok", "mode": "offline-deterministic"}


@app.post("/api/extract")
def extract(body: ExtractIn):
    out = parse(body.transcript)
    status, alerts = triage(out["record"])
    return {**out, "risk_level": status, "risk_alerts": alerts,
            "readback_text": readback(out["record"], status, alerts, body.language)}


@app.post("/api/records", status_code=201)
def create(body: RecordIn):
    return db.insert(body.model_dump())


@app.get("/api/records")
def records():
    rows = db.all_records()
    today = datetime.now(db.IST).date().isoformat()
    return {"records": rows, "summary": {
        "total": len(rows),
        "high_risk": sum(r["risk_level"] in ("HIGH", "CRITICAL") for r in rows),
        "synced_today": sum(r["created_at"].startswith(today) for r in rows)}}


@app.get("/api/records/export")
def export():
    return Response(db.to_csv(), media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": 'attachment; filename="anc_register.csv"'})


@app.delete("/api/records/{rid}", status_code=204)
def remove(rid: int):
    if not db.delete(rid):
        raise HTTPException(404, "Record not found")
