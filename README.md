# Care Command Center

A synthetic-data, non-diagnostic caregiver-clarity platform for a parent or family caregiver after infant/patient hospital discharge.

## Current status

**UI-2 — CCC-2B caregiver action workspace implemented.** Adds four explicit caregiver-initiated mutations on top of the UI-1 read-only layer. Static landing page `/routine` (Start New Session → `POST /api/v1/routine-sessions` → redirect). Session page gains: Run Consistency Check button (`check_initiated` state only), ObservationForm with client-side validation and 1000-character limit (`consistency_assessed` state only), Close Session Record button (`observation_recorded` state only). All mutations are explicit, non-automatic, non-optimistic, and in-flight-guarded against duplicate POSTs. Post-mutation GET refetch for authoritative state. 409 conflict triggers refetch. Network uncertainty shows non-retrying message. Accessibility work targeted to WCAG 2.2 AA, including keyboard, axe, focus, and reflow checks. Backend 254 tests + frontend 240 unit/component + 52 Playwright = 546 total. Unstaged awaiting commit authorization. No real patient data, no AI provider, no persistence beyond in-memory.

## Safety disclaimer

This project uses only synthetic demonstration data. It is not a medical device, does not make clinical decisions, does not process real patient information, and is not a substitute for professional medical advice. No data in this system reflects real infants, patients, or clinical measurements.

## Current implemented capability

- `GET /health` — returns system status, data mode, and current implemented phase (`CCC-2C`)
- `GET /docs` — FastAPI interactive API documentation

**CCC-2A: Uncertain signal quality (9 endpoints)**

- `POST /api/v1/scenario-sessions` — create a new uncertain-signal-quality demonstration session
- `GET /api/v1/scenario-sessions/{id}` — retrieve session state and append-only audit history
- `POST /api/v1/scenario-sessions/{id}/advance` — advance the deterministic scenario signal (two valid calls per session)
- `POST /api/v1/scenario-sessions/{id}/quality-assessment` — run deterministic signal-quality assessment
- `GET /api/v1/scenario-sessions/{id}/care-plan` — retrieve synthetic demonstration care-plan record (idempotent)
- `POST /api/v1/scenario-sessions/{id}/observations` — record caregiver observation (1–1000 chars after trim)
- `POST /api/v1/scenario-sessions/{id}/tasks/{task_id}/acknowledge` — acknowledge the generated placement-check task
- `GET /api/v1/scenario-sessions/{id}/summary` — retrieve structured contact-preparation summary (idempotent)
- `POST /api/v1/scenario-sessions/{id}/resolve` — resolve the demonstration session

**CCC-2B: Routine signal documentation (7 endpoints)**

- `POST /api/v1/routine-sessions` — create a new routine signal documentation demonstration session
- `GET /api/v1/routine-sessions/{id}` — retrieve session state and append-only audit history
- `POST /api/v1/routine-sessions/{id}/consistency-assessment` — run deterministic pattern-consistency assessment
- `GET /api/v1/routine-sessions/{id}/care-plan` — retrieve synthetic routine documentation care-plan record (idempotent)
- `POST /api/v1/routine-sessions/{id}/observations` — record caregiver observation (1–1000 chars after trim)
- `GET /api/v1/routine-sessions/{id}/summary` — retrieve routine documentation summary (idempotent)
- `POST /api/v1/routine-sessions/{id}/resolve` — resolve the routine demonstration session

**CCC-2C: Reference pattern comparison (7 endpoints)**

- `POST /api/v1/comparison-sessions` — create a new reference pattern comparison demonstration session (no request body; synthetic events generated internally)
- `GET /api/v1/comparison-sessions/{id}` — retrieve session state and append-only audit history
- `POST /api/v1/comparison-sessions/{id}/pattern-comparison` — run deterministic pattern-marker comparison (documents that the two synthetic markers differ; no clinical interpretation)
- `GET /api/v1/comparison-sessions/{id}/care-plan` — retrieve synthetic demonstration care-plan record (idempotent; available from `comparison_recorded` onward)
- `POST /api/v1/comparison-sessions/{id}/observations` — record caregiver observation (1–1000 chars after trim)
- `GET /api/v1/comparison-sessions/{id}/summary` — retrieve comparison summary (idempotent; available from `observation_recorded` onward)
- `POST /api/v1/comparison-sessions/{id}/resolve` — resolve the comparison demonstration session

**Synthetic-only comparison boundary:** The comparison annotation may conclude only that the two synthetic pattern markers differ. It does not explain why, assign meaning to the difference, or provide any clinical interpretation. The system uses pattern markers (`pattern_alpha`, `pattern_beta`) that carry no physiological or clinical meaning.

**Non-diagnostic and synthetic-data boundaries:** All three scenarios use only synthetic demonstration data. No scenario makes diagnostic, safety, urgency, or treatment determinations. Observations are attributed to the caregiver and stored verbatim without medical reinterpretation.

**Session persistence:** Sessions are stored in memory only. A server restart clears all sessions. CCC-2A, CCC-2B, and CCC-2C sessions are stored in three independent repositories. This is expected behavior through CCC-2C.

No scenario workflows, database, AI provider, or deployment configuration exists yet.

## Local setup

### Backend

Requirements: Python 3.14, pip 26+

```powershell
# From repository root
python -m venv backend\.venv
Set-Location backend
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
```

Run backend tests:
```powershell
# From backend directory
.\.venv\Scripts\python.exe -m pytest -q
```

Start backend:
```powershell
# From backend directory — set CORS origin to match frontend
$env:CORS_ALLOW_ORIGINS = "http://localhost:3000"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Then visit:
- Health endpoint: http://localhost:8000/health
- Interactive docs: http://localhost:8000/docs

### Frontend

Requirements: Node.js 20.9+

```powershell
# From repository root
Set-Location frontend
npm.cmd install
```

Copy environment template:
```powershell
Copy-Item .env.local.example .env.local
# Edit .env.local and set NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

Run frontend development server:
```powershell
npm.cmd run dev
```

Run all checks:
```powershell
npm.cmd run lint
npm.cmd run type-check
npm.cmd run test
npm.cmd run build
npm.cmd run test:e2e   # starts both servers automatically
```

### Environment variables

| Variable | Required | Default when absent | Purpose |
|---|---|---|---|
| `CORS_ALLOW_ORIGINS` | Backend | `http://localhost:3000` | Comma-separated allowed browser origins |
| `NEXT_PUBLIC_API_BASE_URL` | Frontend | *(configuration_error shown)* | Backend base URL for health fetch |

**UI-2 routes:** Visit `http://localhost:3000/routine` to start a new demonstration session (creates a session via `POST /api/v1/routine-sessions` and redirects to the session workspace). Visit `http://localhost:3000/routine/<session-id>` directly to view an existing session and access all available caregiver actions.

## Current exclusions

- No database (planned)
- No AI provider (planned)
- No deployment or Docker (planned)
- No real patient data (all data synthetic by design)

## Roadmap summary

| Phase  | Description                          | Status   |
|--------|--------------------------------------|----------|
| CCC-0  | Documentation foundation             | Complete |
| CCC-1  | Backend health proof                 | Complete |
| CCC-2A | First deterministic scenario         | Complete |
| CCC-2B | Second scenario                      | Complete |
| CCC-2C | Third scenario                       | Complete |
| UI-0   | Frontend health connection           | Complete |
| UI-1   | CCC-2B read-only workspace           | Complete |
| UI-2   | CCC-2B caregiver action workspace    | Implemented (awaiting commit) |
| CCC-3  | Next.js guided caregiver interface   | Planned  |
| CCC-4  | Persistence                          | Planned  |
| CCC-5  | Optional explanation provider        | Planned  |
| CCC-6  | Deployment, ring concept             | Planned  |

See `docs/implementation-plan.md` for full phase definitions.
