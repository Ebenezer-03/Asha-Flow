# AGENT.md: ASHA-Flow Engineering Spec (condensed)

## Constraints
- Voice-first prototype, Build for Bharat R2 (Healthcare Access). Demo-ready in 90 minutes.
- `docker compose up --build` runs with no `.env` and no API keys. Deterministic offline core. Optional `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` extraction with 5 s timeout and silent fallback.
- One flow, no auth. Mobile-first; split view on desktop.

## Stack
React 18 + Vite + TS + Tailwind + Lucide. FastAPI + Pydantic v2 + SQLite. Web Speech API (`hi-IN`, `ta-IN`, `en-IN`), editable textarea, 3 scenario buttons, `speechSynthesis` read-back. Compose: web :3000, API :8000, `/api` proxied.

## Parser
- Strip fillers: um, uh, umm, aa, hmm, basically, like.
- Backtracks (keep last value, log old → new). Hindi: nahi, nai, sorry, matlab, actually, galti se, wait, ruko. Tamil: illa, illai, sorry, actually, wait, marandhuten. English: no, actually, I mean, correction, make that, wait.
- Fields: patient_name, ward_or_village, pregnancy_month → trimester (1–3 T1, 4–6 T2, 7–9 T3), weight_kg, hemoglobin_g_dl, bp_systolic/diastolic, ifa_tablets, next_visit_date, symptoms.

## Triage
- Hb < 7: CRITICAL severe anemia → immediate PHC/FRU referral for IV iron/transfusion.
- 7 ≤ Hb < 10: HIGH moderate anemia → double IFA monitoring; recheck in 4 weeks.
- BP ≥ 140 systolic or ≥ 90 diastolic: CRITICAL hypertension → urgent MO review; check pre-eclampsia.
- Otherwise STABLE → routine ANC follow-up.

## API
`GET /api/health` · `POST /api/extract {transcript, language}` → record, corrections_log, risk_alerts, readback_text, confidence_score · `POST /api/records` · `GET /api/records` (newest first + total, high_risk, synced_today) · `DELETE /api/records/{id}` · `GET /api/records/export` (RFC-4180 CSV)

## UI
Mic ≥ 80 px with pulse ring. Correction pill (`54 kg → 55 kg`). 3 scenario chips.

## Verify
`pytest backend/test_parser.py`, `npm run build`, `docker compose up --build -d` (UI, health, extract, TTS, save, CSV).

## Deviations in this build
- Visual style follows the project design tokens (cream, ink, lavender, Tailwind v4 `theme.css`) instead of the original off-white/blue palette.
- LLM upgrade not implemented; mode is always `offline-deterministic`.
- Added an INCOMPLETE status so a visit without Hb or BP is never called STABLE.
