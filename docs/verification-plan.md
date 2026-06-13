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

---

## CCC-2A Verification Checklist

- [x] `backend/app/scenarios/__init__.py` exists (package marker)
- [x] `backend/app/scenarios/models.py` exists with all domain enums, models, request validators, and response models
- [x] `backend/app/scenarios/rules.py` exists with pure deterministic generator and assessment functions
- [x] `backend/app/scenarios/content.py` exists with static synthetic care-plan excerpt, labeled non-clinician-authored
- [x] `backend/app/scenarios/repository.py` exists with in-memory session store
- [x] `backend/app/scenarios/router.py` exists with all 9 scenario endpoints
- [x] `backend/tests/test_scenario_rules.py` exists — 8 rules tests
- [x] `backend/tests/test_scenario_endpoints.py` exists — 46 endpoint tests (plus 3 AuditEntry type regression tests added in closeout)
- [x] `docs/ccc-2a-uncertain-signal.md` exists and describes verified behavior only
- [x] 63 tests passed (8 rules + 49 endpoint + 6 health), 0 failed, 0 warnings — verified 2026-06-13
- [x] Deterministic lifecycle: 7 states, 6 transitions, 2 idempotent GET operations
- [x] Safety-language review: no diagnostic, urgency, treatment, normality, or escalation language in any system-authored content
- [x] Synthetic labeling: `data_mode: "synthetic_only"` present on all domain objects; care-plan excerpt labeled `SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED`
- [x] Caregiver/system separation: observation `attributed_to: "caregiver"`, stored verbatim, never rewritten by system
- [x] Provenance fields present: `actor` and `source_description` on every audit entry
- [x] Audit ordering: append-only, 7 state-changing events in chronological order; GET operations produce no audit entries
- [x] Observation validation: empty/whitespace rejected (422), more than 1000 chars rejected (422), trimmed value stored verbatim
- [x] `AuditEntry.from_state` and `AuditEntry.to_state` are `Optional[str]`, verified to accept arbitrary state strings from future scenarios
- [x] No dependency changes: no packages added or removed from `backend/pyproject.toml`
- [x] No secrets, credentials, environment files, or real patient data in repository
- [x] No encoding issues in any committed file
- [x] Feature branch `feat/ccc-2a-uncertain-signal` committed at `40d6581aa73f83f1c0d3362e18b13ce9469f9a2d`
- [x] Merged to `master` via fast-forward at the same hash; working tree clean; nothing pushed
