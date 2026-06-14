# Care Command Center — Implementation Plan

---

## CCC-0 — Documentation foundation

**Deliverable:**
- `CLAUDE.md`
- `README.md`
- `.gitignore`
- `docs/product-brief.md`
- `docs/safety-boundaries.md`
- `docs/architecture-decisions.md`
- `docs/implementation-plan.md`
- `docs/verification-plan.md`

**Dependency:** Empty repository with verified Python environment.

**Definition of done:**
All documentation files exist, are internally consistent, accurately describe approved decisions, and contain no unsupported claims.

**Evidence required:**
- File list confirmed
- No secrets in any file
- No scope claims beyond current phase

**Stop gate:** Roland reviews documentation before CCC-1 begins. No commit without approval.

---

## CCC-1 — Backend health proof

**Deliverable:**
- `backend/pyproject.toml`
- `backend/app/__init__.py`
- `backend/app/main.py`
- `backend/tests/__init__.py`
- `backend/tests/test_health.py`
- `backend/.venv` (local environment, not committed)

**Dependency:** CCC-0 documentation complete.

**Definition of done:**
- Virtual environment created at `backend/.venv`
- `fastapi[standard]`, `pytest`, and `httpx` installed
- `GET /health` returns exact approved contract
- `GET /docs` loads
- All automated tests pass
- No database, no scenarios, no AI provider, no frontend, no secrets

**Evidence required:**
- Exact pip install command and version output
- Exact `pytest -q` output showing all tests passed
- Exact JSON response from `GET /health`
- Confirmation that `/docs` loads
- `git status --short` output

**Stop gate:** Roland reviews and approves before CCC-2A begins. No commit without approval.

---

## CCC-2A — First deterministic scenario: uncertain signal quality

**Deliverable:**
- One complete scenario: uncertain signal quality
- Synthetic telemetry generator
- Signal reliability assessment (deterministic, rule-based)
- Observation documentation prompt
- Relevant care-plan excerpt retrieval from synthetic demonstration text
- Professional contact preparation summary
- Scenario lifecycle endpoints
- Scenario-specific tests

**Dependency:** CCC-1 verified and Roland approves CCC-2A scope.

**Definition of done:**
- Full scenario lifecycle: signal → reliability → documentation prompt → care-plan excerpt → summary
- All five caregiver questions answered for this scenario
- Synthetic data labeled throughout
- No diagnostic language
- All tests pass
- No real patient data

**Evidence required:**
- Exact pytest output
- Manual API walkthrough of the full scenario lifecycle
- Safety language review
- Scope review confirming no new packages beyond approved list

**Stop gate:** Roland reviews before CCC-2B begins. Shared abstractions must be identified and documented.

---

## CCC-2B — Second scenario

**Deliverable:**
- A second distinct scenario using stable shared abstractions from CCC-2A
- Scenario-specific synthetic telemetry and care-plan content
- Regression tests confirming CCC-2A scenario still passes

**Dependency:** CCC-2A scenario lifecycle verified. Shared abstractions stable. Roland approves CCC-2B scope.

**Definition of done:**
- Second scenario passes all lifecycle tests
- CCC-2A regression tests pass
- Shared abstractions documented

**Evidence required:**
- Exact pytest output including CCC-2A regression tests
- Scope review confirming no speculative abstractions

**Stop gate:** Roland reviews before CCC-2C begins.

---

## CCC-2C — Third scenario

**Deliverable:**
- A third distinct scenario
- Updated regression suite covering all three scenarios
- Confirmed reuse pattern across all scenarios

**Dependency:** CCC-2B verified. Reuse patterns confirmed. Roland approves CCC-2C scope.

**Definition of done:**
- All three scenarios pass
- Regression suite covers all scenarios
- Shared abstractions documented and proven across three cases

**Evidence required:**
- Full pytest output for all three scenarios
- Reuse and abstraction summary

**Stop gate:** Roland reviews before UI-0 begins.

---

## UI-0 — Frontend health connection foundation

**Deliverable:**
- Next.js 16 + TypeScript frontend, App Router
- Five view states: `loading`, `connected`, `backend_unavailable`, `malformed_response`, `configuration_error`
- Live connection to FastAPI `/health` endpoint with runtime response validation
- Persistent synthetic notice: `SYNTHETIC DEMONSTRATION DATA ONLY — NOT REAL PATIENT DATA.`
- Retry control for recoverable failure states (`backend_unavailable`, `malformed_response`)
- Configuration error state is non-retryable
- CORS middleware on FastAPI with startup validation
- WCAG 2.2 AA accessibility target (automated axe scan + manual)
- 254 backend tests + 47 frontend unit/component + 10 Playwright = 311 total

**Dependency:** CCC-2C verified. Roland approves UI-0 scope, toolchain, and manifest.

**Toolchain (locked):**
- Next.js 16.2.9, React 19.2.7, TypeScript 6.0.3
- Vitest 4.1.8 + jsdom + @testing-library/react
- @playwright/test 1.60.0 + @axe-core/playwright 4.11.3
- eslint 9.39.4 + eslint-config-next 16.2.9

**Environment variables:**
- `CORS_ALLOW_ORIGINS` (backend): comma-separated allowed origins; defaults to `http://localhost:3000`
- `NEXT_PUBLIC_API_BASE_URL` (frontend): backend base URL; absence/blank → `configuration_error` state

**Definition of done:**
- Frontend renders in Chromium browser
- Live `/health` response displayed (implemented_phase, data_mode, system, diagnostic, ai_required)
- All five view states implemented and testable
- Retry control works for recoverable failures; absent for `configuration_error`
- Synthetic notice always visible
- Lint: zero errors; type-check: zero errors; build: success
- Backend tests: 254 passed; frontend unit: 47 passed; Playwright: 10 passed
- Automated axe scan: zero violations
- Exactly 35 tracked files staged (29 added + 6 modified)
- No scenario workflows, no session creation, no care-plan or observation UI

**Evidence required:**
- Exact test output for all three test suites
- Five screenshots captured in `artifacts/ui-0/`
- `git diff --cached --name-status` confirming exactly 35 files

**Stop gate:** Roland reviews and approves before UI-0 commit and before UI-1 begins.

---

## UI-1 — CCC-2B scenario workflow

**Dependency:** UI-0 committed. Roland approves UI-1 scope.

**Deliverable:** Planned, not yet defined.

---

## CCC-3 — Next.js guided caregiver interface

**Deliverable:**
- Next.js + TypeScript frontend
- Pages covering each of the five caregiver questions
- Integration with backend scenario endpoints
- Synthetic data labels visible in the UI
- Non-diagnostic language throughout

**Dependency:** CCC-2C verified. Roland approves CCC-3 scope and frontend toolchain.

**Definition of done:**
- Caregiver can walk through all five questions for at least one scenario
- Synthetic data labels present on all data surfaces
- No diagnostic language
- All frontend tests pass

**Evidence required:**
- Browser walkthrough of full caregiver flow
- Screenshot or recording
- Test output

**Stop gate:** Roland reviews before CCC-4 begins.

---

## CCC-4 — Persistence

**Deliverable:**
- Database (SQLite initially; PostgreSQL compatibility evaluated)
- Schema for scenario sessions and observation notes
- Migration tooling
- Tests covering persistence

**Dependency:** CCC-3 verified. Data model stable. Roland approves CCC-4 scope and database choice.

**Definition of done:**
- Observation notes persist across sessions
- Migrations run cleanly
- All tests pass

**Evidence required:**
- Migration command output
- Persistence test output
- Schema documented

**Stop gate:** Roland reviews before CCC-5 begins.

---

## CCC-5 — Optional explanation provider

**Deliverable:**
- AI explanation integration (provider selected with Roland's approval)
- AI output clearly labeled as AI-generated
- Fallback to deterministic workflow when AI is unavailable
- No AI output presented as clinical advice

**Dependency:** CCC-4 verified. Roland approves provider selection and integration scope.

**Definition of done:**
- AI explanation appears alongside (not instead of) deterministic content
- Fallback verified
- No clinical claim language in AI output
- Tests cover both AI-present and AI-absent paths

**Evidence required:**
- Test output covering both paths
- Safety language review of AI output templates

**Stop gate:** Roland reviews before CCC-6 begins.

---

## CCC-6 — Deployment, ring concept, portfolio integration

**Deliverable:**
- Docker configuration
- Cloud deployment (target selected with Roland's approval)
- Caregiver ring interface concept: notification and acknowledgment (hardware implementation deferred)
- Portfolio integration if approved

**Dependency:** CCC-5 verified (or CCC-5 explicitly deferred by Roland). Roland approves deployment target and ring concept scope.

**Definition of done:**
- Application deploys and health endpoint returns correct response in the cloud environment
- Ring notification pattern defined and documented
- Portfolio integration complete if approved

**Evidence required:**
- Live deployment health check with exact response
- Ring concept documentation
- Portfolio integration verification

**Stop gate:** Roland reviews the final deployed state.
