# ASHA-Flow: Voice-to-Register Sync for Rural Healthcare

> **Build for Bharat · Round 2** · Track: Healthcare Access · Team 8-BIT (Chennai Institute of Technology)

ASHA-Flow turns messy, code-switched visit notes (Hinglish, Tanglish, English) into structured maternal health records, NHM-style risk alerts and a spoken read-back.

| Traditional portals | Generic voice typing | ASHA-Flow |
|---|---|---|
| Many English dropdowns | Unstructured paragraphs | Structured clinical fields |
| No help with corrections | Logs both numbers | *"54 kg, nahi 55 kg"* resolves to 55 kg |
| Visual proofreading | No verification | Read-back in Hindi, Tamil or English |
| No triage | No triage | Flags for Hb < 10 g/dL and BP ≥ 140/90 |

## Quick start (no API keys, no `.env`)

```bash
git clone https://github.com/Ebenezer-03/Verba.git
cd Verba
docker compose up --build
```

- Web app: http://localhost:3000
- API docs: http://localhost:8000/docs
- Port busy? `WEB_PORT=3100 docker compose up --build` (PowerShell: `$env:WEB_PORT=3100; docker compose up --build`)

## Flow

1. Tap the mic, or type / dictate (e.g. with Wispr Flow) into the note box:
   > Sunita Devi, Ward 4, um, 6th month pregnancy checkup. Weight 54 kg, nahi 55 kg hai. Hemoglobin 9.2, iron folic acid 30 tablets diya, next ANC visit 15 December.
2. The health card fills in, shows `54 kg → 55 kg`, and flags moderate anemia.
3. The app reads a summary back.
4. **Confirm & Sync** saves to SQLite. **Export CSV** downloads the register.

## Architecture

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4, Web Speech API
- **Backend:** Python 3.11, FastAPI, rule-based multilingual parser, triage rules, SQLite
- **Deploy:** Docker Compose (nginx proxies `/api`), persistent volume

## Tests

```bash
docker compose exec backend pytest test_parser.py
```

## Limitations

- Prototype with fictional seed data. **Not a medical device**; a health worker must verify every entry.
- Parsing and storage run locally. Live browser speech recognition (Chrome) usually needs internet; typing and keyboard dictation do not depend on it.
- The parser is rule-based, with a limited Devanagari / Tamil-script vocabulary.
- Triage covers only Hb and BP. Hb 10–10.9 is not flagged, and symptoms such as bleeding raise no alert.
- The CSV uses its own column layout; it has not been validated against the RCH/ANMOL import format.
- No authentication or encryption. Ports bind to localhost only.
