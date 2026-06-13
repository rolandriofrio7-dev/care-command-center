# Care Command Center — Verification Plan

---

## Verification categories

### Environment

Confirm the expected Python version, pip version, and virtual environment are in place before testing.

### Automated tests

All automated tests must pass with no errors and no unexpected skips before a phase is reported as complete.

### Manual API verification

The health endpoint and OpenAPI documentation must be manually verified by starting the server and observing the actual response.

### Behavioral correctness

Endpoint responses must match the exact approved contract. Boolean fields must be boolean (not string). String fields must match expected values exactly.

### Safety language

No documentation, endpoint response, or code comment may contain diagnostic, prescriptive, or urgency language.

### Scope boundaries

No code, documentation, or dependency may exist outside the approved scope for the current phase.

### Privacy

No real patient, infant, or caregiver data may exist in the repository. No environment files with real credentials may be committed.

### Secrets

No API keys, passwords, tokens, or credentials may exist anywhere in the repository.

### Git state

The exact `git status --short` output must be recorded before reporting a phase complete.

### Handoff quality

Documentation must be sufficient for a different model or engineer to understand the project state and continue work on the next phase.

---

## CCC-0 Verification Checklist

- [ ] `CLAUDE.md` exists and includes all required sections
- [ ] `README.md` exists and includes all required sections
- [ ] `.gitignore` exists and covers Python, Node, virtual environments, and environment files
- [ ] `docs/product-brief.md` exists and includes all required sections
- [ ] `docs/safety-boundaries.md` exists and includes all required sections
- [ ] `docs/architecture-decisions.md` exists with Decision/Reason/Alternatives/Status/Revisit for each decision
- [ ] `docs/implementation-plan.md` exists with Deliverable/Dependency/Definition-of-done/Evidence/Stop-gate for each phase
- [ ] `docs/verification-plan.md` exists (this file)
- [ ] No documentation file contains diagnostic or prescriptive language
- [ ] No documentation file claims a feature exists that has not been implemented
- [ ] No documentation file contains API keys, credentials, or secrets
- [ ] `git status --short` recorded

---

## CCC-1 Verification Checklist

- [ ] `backend/pyproject.toml` exists with correct Python version constraint and approved dependencies only
- [ ] `backend/app/__init__.py` exists
- [ ] `backend/app/main.py` exists with `GET /health` endpoint
- [ ] `backend/tests/__init__.py` exists
- [ ] `backend/tests/test_health.py` exists with tests for all required contract fields
- [ ] `backend/.venv` exists
- [ ] `.venv` is not committed (covered by `.gitignore`)
- [ ] Virtual environment Python version confirmed as 3.14.x
- [ ] Dependencies installed: exact package names and versions recorded
- [ ] No disallowed packages installed (SQLAlchemy, Alembic, Pydantic Settings, dotenv, Anthropic SDK, database drivers)
- [ ] Exact `pytest -q` command run and all tests passed
- [ ] Exact test output recorded
- [ ] Server started with exact uvicorn command
- [ ] `GET /health` returns HTTP 200
- [ ] `GET /health` response matches exact approved contract:
  - [ ] `status` = `"ok"`
  - [ ] `system` = `"care-command-center"`
  - [ ] `data_mode` = `"synthetic_only"`
  - [ ] `diagnostic` = `false` (boolean, not string)
  - [ ] `ai_required` = `false` (boolean, not string)
  - [ ] `implemented_phase` = `"CCC-1"`
- [ ] `GET /docs` loads successfully
- [ ] No database files in repository
- [ ] No scenario files in repository
- [ ] No frontend files in repository
- [ ] No AI provider configuration in repository
- [ ] No API keys or secrets in repository
- [ ] `git status --short` recorded
- [ ] No commit made
