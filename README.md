<div align="center">

<img src="docs/images/banner.png" alt="ASHA-Flow: speak the visit, the register writes itself" width="100%">

# ASHA-Flow

**A**ccredited **S**ocial **H**ealth **A**ctivist voice-to-register **Flow**

**Messy field speech in. Reviewed maternal health records out.**<br>
Speak a visit note in Hinglish, Tanglish or English, check it by ear, and save it to a register.

[**Live demo ↗**](https://asha-flow.vercel.app) &nbsp;·&nbsp; [**Run it ↗**](#run-locally) &nbsp;·&nbsp; [**API docs ↗**](#a-runnable-api-call) &nbsp;·&nbsp; [**Pipeline ↗**](#architecture)

![Prototype](https://img.shields.io/badge/status-prototype-f0d7ff?labelColor=1a1a1a) ![No API keys](https://img.shields.io/badge/API_keys-none-034f46?labelColor=1a1a1a) ![Docker Compose](https://img.shields.io/badge/run-docker_compose-ffffeb?labelColor=1a1a1a) ![Tests](https://img.shields.io/badge/backend_tests-33_passing-034f46?labelColor=1a1a1a)

[Why ASHA-Flow](#why-asha-flow) · [Features](#what-you-can-do) · [Screenshots](#in-action) · [Architecture](#architecture) · [Technical design](#technical-design) · [Run locally](#run-locally) · [For&nbsp;judges](#for-build-for-bharat-judges)

<img src="docs/images/home.png" alt="ASHA-Flow workbench: voice capture on the left, ANC register on the right" width="100%">

</div>

## Why ASHA-Flow

ASHA-Flow is a voice-first workbench for antenatal care (ANC) visits. It turns a natural, self-correcting, code-switched visit note into a structured record, flags high-risk readings, reads a summary back, and saves only after the worker confirms.

The first audience is **Accredited Social Health Activists and ANMs** recording door-to-door visits, and **PHC Medical Officers** who act on the flags. For example: say *"Weight 54 kg, nahi 55 kg hai. Hemoglobin 9.2"*, see 55 kg kept and the change shown, hear the moderate anemia alert, and sync the row to the register.

| What the user needs | What ASHA-Flow provides | Why it matters |
|---|---|---|
| Capture without a form | Mic, typing or keyboard dictation (such as Wispr Flow) into one note box | The visit is recorded the way it is spoken. |
| Corrections that stick | Backtrack resolution in Hindi, Tamil and English, with an old → new log | Two conflicting numbers never reach the card silently. |
| Verification by ear | Read-back summary in Hindi, Tamil or English | The worker can check the entry without proofreading a table. |
| Early risk signals | Rule-based Hb and blood pressure flags with a next action | The rules are visible, testable and deterministic. |
| Honest gaps | **Incomplete** status when Hb or BP was not captured | A visit with missing vitals is never labelled stable. |
| Data that travels | Local SQLite register with CSV export | Records can leave the device in an open format. |

The parser extracts, the triage rules flag, the worker decides. The web app connects those into one workflow: **speak → resolve → review → hear → confirm → export**.

## What you can do

### Speak the note as it comes
Fillers, mixed languages and mid-sentence corrections are expected input. Three built-in field scenarios let you try it without a microphone.

[Parser →](backend/parser.py)

### See what changed
Every resolved correction appears beside its field as a struck-through pill, for example ~~54 kg~~ → **55 kg**.

[Correction tests →](backend/test_parser.py)

### Catch risk before leaving the house
Anemia and hypertension flags appear with the card, each with a suggested next step.

[Triage rules →](backend/triage.py)

### Confirm, sync and export
Nothing is stored until **Confirm & Sync**. The register shows totals, a high-risk filter and a one-click CSV download.

[Register and export →](backend/database.py)

## In action

<table>
<tr>
<td width="50%" align="center" valign="top">
<h3>A correction, resolved</h3>
<img src="docs/images/card-hi.png" alt="Health card showing weight corrected from 54 kg to 55 kg and a moderate anemia flag" width="100%">
<p><sub>Hinglish: the corrected weight is kept and Hb 9.2 g/dL raises a high-risk flag.</sub></p>
</td>
<td width="50%" align="center" valign="top">
<h3>A critical flag</h3>
<img src="docs/images/card-ta.png" alt="Health card showing a critical gestational hypertension flag from a Tanglish note" width="100%">
<p><sub>Tanglish: BP 140/90 raises a critical alert; <i>"62 kg illa 64 kg"</i> resolves to 64 kg.</sub></p>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<h3>Hear it before saving</h3>
<img src="docs/images/readback.png" alt="Read-back panel with a Hindi summary and the Confirm and Sync button" width="100%">
<p><sub>The Hindi summary is written in Latin script and passed to the browser's speech engine.</sub></p>
</td>
<td width="50%" align="center" valign="top">
<h3>The register</h3>
<img src="docs/images/register.png" alt="ANC register with total, high-risk and synced-today counts" width="100%">
<p><sub>Totals, a high-risk filter and CSV export.</sub></p>
</td>
</tr>
</table>

<p align="center"><sub>All people and values shown are fictional demo data.</sub></p>

## Architecture

<p align="center">
<img src="docs/images/architecture.png" alt="Architecture: browser capture, review, read-back and confirm, backed by a FastAPI parser, triage rules and SQLite" width="100%">
</p>

1. **Capture and resolve.** The browser sends the note to `/api/extract`. The parser normalizes it, follows each correction chain and range-checks every vital.
2. **Review and verify.** The API returns the record, corrections, warnings, alerts and read-back text. The browser shows and speaks them.
3. **Confirm and keep.** `/api/records` validates the record, recomputes its risk level on the server and writes it to SQLite on a Docker volume.

**Trust boundaries.** Parsing, triage and storage run on your machine; no model or external API receives the note from the backend. Live browser speech recognition is provided by the browser and, in Chrome, usually sends audio to an online service. There is no authentication or encryption, so the Docker setup binds both ports to `127.0.0.1` only. The [hosted demo](#hosted-demo) is public and processes notes on Vercel.

## Technical design

### A typed record
One flat, validated row per visit. Bounds are enforced by Pydantic on save.

| Field | Type | Accepted range | Notes |
|---|---|---|---|
| `patient_name` | text | 1–80 characters | Required to save |
| `ward_or_village` | text | ≤ 80 characters | `Ward N`, village or panchayat |
| `pregnancy_month`, `trimester` | int, `T1`–`T3` | 1–9 | 1–3 T1, 4–6 T2, 7–9 T3 |
| `weight_kg` | float | 25–200 | |
| `hemoglobin_g_dl` | float | 2–20 | |
| `bp_systolic`, `bp_diastolic` | int | 60–260, 30–180 | Parser also requires systolic > diastolic |
| `ifa_tablets` | int | 0–400 | Iron and folic acid count |
| `next_visit_date` | text | ≤ 40 characters | As spoken, such as `15 December` |
| `symptoms` | list | | Swelling, headache, dizziness, bleeding, fatigue |
| `risk_level` | enum | | Computed server-side only |

### Backtrack resolution
Each field is found once, then followed through `<trigger> <new value>` chains. The last value wins and every change is logged.

| Language | Triggers |
|---|---|
| Hindi / Hinglish | nahi, nai, sorry, matlab, actually, galti se, wait, ruko |
| Tamil / Tanglish | illa, illai, sorry, actually, wait, marandhuten |
| English | no, actually, I mean, correction, make that, wait |

A bare number that belongs to another field is not treated as a correction: in *"Hb 9.2, actually 30 tablets diya"*, hemoglobin stays 9.2. A limited Devanagari and Tamil-script vocabulary maps native-script speech output to the same rules.

### Triage rules

| Condition | Level | Suggested action |
|---|---|---|
| Hb < 7.0 g/dL | Critical | Immediate PHC/FRU referral for IV iron or transfusion |
| 7.0 ≤ Hb < 10.0 g/dL | High | Double IFA dosage monitoring; recheck Hb in 4 weeks |
| BP ≥ 140 systolic or ≥ 90 diastolic | Critical | Urgent Medical Officer review; check for pre-eclampsia |
| Hb or BP missing, no other alert | Incomplete | Record the missing vital |
| Otherwise | Stable | Routine ANC follow-up |

### Failure handling

| Situation | Behaviour |
|---|---|
| Value outside its range | Ignored, with a visible warning |
| Missing patient name | Saving is disabled |
| Note edited after extraction | Old card is discarded; late responses are dropped |
| No speech support or no mic permission | Message shown; typing and dictation still work |
| Spreadsheet formula in a text field | Neutralized in CSV export |

### A runnable API call

```bash
curl -s http://localhost:8000/api/extract -H "Content-Type: application/json" \
  -d '{"transcript":"Sunita Devi, Ward 4. Weight 54 kg, nahi 55 kg. Hb 9.2","language":"hi-IN"}'
```

The response includes:

```json
"corrections_log": [{ "field": "weight_kg", "label": "Weight", "old": "54 kg", "new": "55 kg" }],
"risk_level": "HIGH"
```

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Status and mode |
| `POST /api/extract` | Note → record, corrections, alerts, read-back |
| `POST /api/records` | Save a confirmed record |
| `GET /api/records` | Newest-first register with summary counts |
| `DELETE /api/records/{id}` | Delete a record |
| `GET /api/records/export` | CSV download |

Interactive docs: http://localhost:8000/docs

## Run locally

You only need Docker. No API keys and no `.env` file.

```bash
git clone https://github.com/Ebenezer-03/Asha-Flow.git
cd Asha-Flow
docker compose up --build
```

Open http://localhost:3000. Chrome gives the best speech support.

Port already in use?

```bash
WEB_PORT=3100 docker compose up --build                 # bash
$env:WEB_PORT=3100; docker compose up --build           # PowerShell
```

**Without Docker** (Python 3.11+ and Node.js 22+), in two terminals:

```bash
cd backend && pip install -r requirements.txt && uvicorn main:app --port 8000
cd frontend && npm ci && npm run dev                    # http://localhost:5173
```

### Hosted demo

https://asha-flow.vercel.app runs the frontend as static files and the API as a Vercel Python function ([vercel.json](vercel.json), [api/index.py](api/index.py)).

> **Do not enter real patient details.** The demo has no login, so any visitor can read, add or delete records. Its SQLite file is temporary: records can disappear or differ between requests. Use Docker for a persistent register.

## For Build for Bharat judges

| What to review | Where |
|---|---|
| Backtrack and code-switching engine | [backend/parser.py](backend/parser.py) |
| Clinical risk rules and read-back text | [backend/triage.py](backend/triage.py) |
| Scenario, edge-case and API tests | [backend/test_parser.py](backend/test_parser.py) |
| Voice input and spoken output | [frontend/src/hooks/useVoice.ts](frontend/src/hooks/useVoice.ts) |
| Zero-key deployment | [docker-compose.yml](docker-compose.yml) |
| End-to-end browser check | [video/capture.mjs](video/capture.mjs) |
| Original spec and deviations | [AGENT.md](AGENT.md) |

### Limitations

- **Not a medical device.** A health worker must verify every entry.
- Triage covers only Hb and blood pressure. **Hb 10.0–10.9 g/dL is not flagged**, and symptoms such as bleeding raise no alert.
- The parser is rule-based and tuned to the phrasing it was tested on.
- Live microphone recognition and audible read-back are not covered by automated tests.
- The CSV uses its own column layout and has not been validated against the RCH/ANMOL import format.

### Next steps

Validate the rules with Medical Officers, add mild-anemia and danger-sign flags, pilot with ASHAs in one PHC block, then evaluate stronger speech-to-text and RCH/ABDM integration.

## Build and validate

| Component | Technology |
|---|---|
| Interface | React 18, TypeScript, Vite, Tailwind CSS v4, Lucide icons |
| Design system | Cream, ink, lavender and forest tokens; EB Garamond and Figtree |
| API | Python 3.11, FastAPI, Pydantic v2 |
| Storage | SQLite |
| Voice | Web Speech API and SpeechSynthesis |
| Delivery | Docker Compose and nginx |

```bash
docker compose exec backend pytest test_parser.py       # parser, triage and API tests
cd frontend && npm ci && npm run build                  # type check and production build
```

The browser check drives the running app through the three scenarios, saving, reload persistence, CSV content and a 360 px mobile layout. It currently targets Chrome on Windows: `cd video && npm ci && node capture.mjs`.

## Guides

| Guide | What it covers |
|---|---|
| [Engineering spec](AGENT.md) | Constraints, parser, triage, API, deviations |
| [Sprint checklist](STEPS.md) | Submission steps |
| [Demo video build](video/render.sh) | HyperFrames composition with local narration |
| [README artwork](docs/art.mjs) | Banner and diagram in the design system |

## License and AI disclosure

Built by **Team 8-BIT**, Chennai Institute of Technology, for Build for Bharat 2026, Round 2 (Healthcare Access).

No license file has been added yet, so default copyright applies. Third-party dependencies keep their own licenses. An AI coding assistant was used for development and documentation, and the demo video uses synthetic narration. The running application calls no language model.
