# Care Command Center

A synthetic-data, non-diagnostic caregiver-clarity platform for a parent or family caregiver after infant hospital discharge.

## Current status

**CCC-1 — Minimal backend proof.** Health endpoint running and tested. No caregiver workflow exists yet.

## Safety disclaimer

This project uses only synthetic demonstration data. It is not a medical device, does not make clinical decisions, does not process real patient information, and is not a substitute for professional medical advice. No data in this system reflects real infants, patients, or clinical measurements.

## Current implemented capability

- `GET /health` — returns system status, data mode, and current implemented phase
- `GET /docs` — FastAPI interactive API documentation

No caregiver workflow, scenario engine, AI provider, or frontend exists yet.

## Local backend setup

Requirements: Python 3.14, pip 26+

```powershell
# From repository root
python -m venv backend\.venv

# Install project and dev dependencies
Set-Location backend
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
```

## Test command

```powershell
# From backend directory
.\.venv\Scripts\python.exe -m pytest -q
```

## Server start command

```powershell
# From backend directory
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Then visit:
- Health endpoint: http://127.0.0.1:8000/health
- Interactive docs: http://127.0.0.1:8000/docs

## Current exclusions

- No caregiver workflow
- No scenario engine
- No AI provider
- No database
- No frontend
- No deployment
- No Docker
- No real patient data

## Roadmap summary

| Phase  | Description                          | Status   |
|--------|--------------------------------------|----------|
| CCC-0  | Documentation foundation             | Complete |
| CCC-1  | Backend health proof                 | Complete |
| CCC-2A | First deterministic scenario         | Planned  |
| CCC-2B | Second scenario                      | Planned  |
| CCC-2C | Third scenario                       | Planned  |
| CCC-3  | Next.js guided caregiver interface   | Planned  |
| CCC-4  | Persistence                          | Planned  |
| CCC-5  | Optional explanation provider        | Planned  |
| CCC-6  | Deployment, ring concept             | Planned  |

See `docs/implementation-plan.md` for full phase definitions.
