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

---

## CCC-2B Verification Checklist

### Manifest

- [ ] `backend/app/scenarios/routine_models.py` created — all CCC-2B domain enums, models, exception, and response models
- [ ] `backend/app/scenarios/routine_rules.py` created — `generate_routine_snapshot_event()` and `assess_routine_consistency()`
- [ ] `backend/app/scenarios/routine_content.py` created — `ROUTINE_CHECK_CARE_PLAN_EXCERPT` with approved metadata and content
- [ ] `backend/app/scenarios/routine_repository.py` created — independent `_routine_sessions` dict, four CRUD functions
- [ ] `backend/app/scenarios/routine_router.py` created — 7 endpoints, local helpers, `_build_routine_summary()`
- [ ] `backend/tests/test_routine_rules.py` created — 11 deterministic-rule tests
- [ ] `backend/tests/test_routine_endpoints.py` created — 62 endpoint integration tests (see count deviation note)
- [ ] `docs/ccc-2b-routine-signal-documentation.md` created — implementation record
- [ ] `CLAUDE.md` updated — current phase to CCC-2B, test count updated, reading order updated
- [ ] `README.md` updated — CCC-2B status, seven routine endpoints, non-diagnostic boundaries
- [ ] `backend/app/main.py` updated — routine_router mounted, implemented_phase updated to CCC-2B
- [ ] `backend/tests/test_health.py` updated — phase assertions to CCC-2B, test renamed
- [ ] `docs/verification-plan.md` updated — this checklist added
- [ ] No other files modified

### Lifecycle

- [ ] `POST /api/v1/routine-sessions` → 201, `state: check_initiated`, `scenario_type: routine_signal_documentation`
- [ ] `POST /consistency-assessment` → 200, `state: consistency_assessed`, `consistency: consistent`
- [ ] `GET /care-plan` → 200, idempotent, `excerpt_id: DEMO-CP-ROUTINE-001`, no state change
- [ ] `POST /observations` → 201, `state: observation_recorded`, `attributed_to: caregiver`
- [ ] `GET /summary` → 200, idempotent, exact approved wording, no state change
- [ ] `POST /resolve` → 200, `state: resolved`
- [ ] `GET /session` after full lifecycle → `audit_history` length 4, correct order

### Deterministic fail-closed rule

- [ ] `assess_routine_consistency()` raises `RoutineConsistencyAssessmentError` for empty readings
- [ ] `assess_routine_consistency()` raises for wrong `event_type`
- [ ] `assess_routine_consistency()` raises for wrong `data_mode`
- [ ] `assess_routine_consistency()` raises when any reading label is not `consistent`
- [ ] Router translates error to HTTP 409 with approved message
- [ ] State remains `check_initiated` after failure; no audit entry created; no assessment stored

### Care-plan identity

- [ ] `excerpt_id` = `DEMO-CP-ROUTINE-001`
- [ ] `version` = `1.0`
- [ ] `title` = `Routine Documentation Format`
- [ ] `source_label` contains `NOT CLINICIAN-AUTHORED`
- [ ] `relevant_to` = `routine_signal_documentation`
- [ ] `data_mode` = `synthetic_only`
- [ ] Content matches approved text verbatim

### Observation contract

- [ ] Empty string (`""`) → 422
- [ ] Whitespace-only → 422
- [ ] More than 1000 characters → 422
- [ ] Text trimmed before validation; trimmed value stored verbatim
- [ ] `attributed_to` = `"caregiver"` on stored observation
- [ ] `data_mode` = `"synthetic_only"` on stored observation
- [ ] Observation text not rewritten or reinterpreted in any response

### Neutral summary wording

- [ ] `routine_signal_record` matches exactly: `A synthetic routine snapshot was recorded with a consistent pattern across the demonstration readings.`
- [ ] `consistency_assessment` matches exactly: `The deterministic rule found that every provided synthetic reading used the approved consistent-pattern label.`
- [ ] `record_review_points` contains exactly the 4 approved strings in order
- [ ] `record_note` matches exactly: `This summary organizes synthetic demonstration information for the caregiver's records.`
- [ ] `caregiver_observation.attributed_to` = `"caregiver"`
- [ ] `caregiver_observation.text` matches submitted observation verbatim
- [ ] `care_plan_reference.excerpt_id` = `"DEMO-CP-ROUTINE-001"`

### Repository isolation

- [ ] CCC-2A session ID not retrievable via `/api/v1/routine-sessions/{id}`
- [ ] Routine session ID not retrievable via `/api/v1/scenario-sessions/{id}`
- [ ] `clear_all_routine_sessions()` does not affect CCC-2A `_sessions`
- [ ] `clear_all_sessions()` does not affect CCC-2B `_routine_sessions`
- [ ] `routine_router.py` does not import from `repository.py`, `rules.py`, `content.py`, or `models.py` state enums

### Audit order and provenance

- [ ] After full lifecycle: 4 audit entries in order
- [ ] Entry 0: `event_type: routine_session_created`, `actor: system`, `source: scenario_engine`, `from_state: null`, `to_state: check_initiated`
- [ ] Entry 1: `event_type: signal_consistency_assessed`, `actor: system`, `source: deterministic_rule`
- [ ] Entry 2: `event_type: observation_recorded`, `actor: caregiver`, `source: caregiver_input`
- [ ] Entry 3: `event_type: routine_session_resolved`, `actor: caregiver`, `source: caregiver_action`

### GET non-mutation

- [ ] `GET /care-plan` called twice: state unchanged, audit length unchanged
- [ ] `GET /summary` called twice: state unchanged, audit length unchanged
- [ ] `GET /session` does not add audit entries

### Safety-language audit

No system-authored content (rules output, care-plan content, summary fields) contains:
- [ ] contact / healthcare team / healthcare professional
- [ ] follow-up / appointment / expected range
- [ ] normal / abnormal / safe / unsafe
- [ ] diagnos / urgent / emergency / critical
- [ ] treatment / prescribe / medication
- [ ] next-action recommendations

### Test count

- [ ] `pytest -q` reports 136 passed, 0 failed — confirmed on branch
- [ ] Deviation from 134 target: +2 endpoint tests (`test_routine_empty_observation_returns_422` and `test_routine_observation_text_trimmed_and_preserved_verbatim` are both meaningful and retained; Roland must approve consolidation if 60-endpoint target is required)
- [ ] Existing 63 tests from CCC-0 through CCC-2A continue to pass unchanged
- [ ] `test_health_implemented_phase_is_ccc2b` replaces `test_health_implemented_phase_is_ccc2a` (rename only)

### Secrets, encoding, and dependency review

- [ ] No API keys, passwords, tokens, or credentials in any new or modified file
- [ ] All new source files are valid UTF-8 with no encoding issues
- [ ] `backend/pyproject.toml` unchanged — no new dependencies added
- [ ] `.gitignore` unchanged

### Commit and merge gates

- [ ] `git diff --cached --check` clean (no whitespace errors)
- [ ] `git diff --cached --name-status` shows exactly 8 A and 5 M
- [ ] `git status --short` shows only the 13 staged files, nothing else
- [ ] Roland authorizes feature-branch commit before `git commit` is run
- [ ] Roland authorizes merge before `git merge --ff-only` is run
- [ ] Roland authorizes push (deferred)

---

## CCC-2C Verification Checklist

### Manifest

- [ ] `backend/app/scenarios/comparison_models.py` created — all CCC-2C domain enums, models, exception, and response models
- [ ] `backend/app/scenarios/comparison_rules.py` created — `generate_reference_event()`, `generate_current_event()`, `compare_synthetic_patterns()` (14 conditions, pure function)
- [ ] `backend/app/scenarios/comparison_content.py` created — `COMPARISON_CARE_PLAN_EXCERPT` with approved metadata and verbatim content
- [ ] `backend/app/scenarios/comparison_repository.py` created — independent `_comparison_sessions` dict, four CRUD functions
- [ ] `backend/app/scenarios/comparison_router.py` created — 7 endpoints, local helpers, `_build_comparison_summary()`
- [ ] `backend/tests/test_comparison_rules.py` created — 31 deterministic-rule tests
- [ ] `backend/tests/test_comparison_endpoints.py` created — 78 endpoint integration tests
- [ ] `docs/ccc-2c-reference-pattern-comparison.md` created — implementation record
- [ ] `CLAUDE.md` updated — current phase to CCC-2C, test count 245, reading order updated
- [ ] `README.md` updated — CCC-2C status, seven comparison endpoints, non-interpretive comparison boundary
- [ ] `backend/app/main.py` updated — comparison_router mounted, implemented_phase updated to CCC-2C
- [ ] `backend/tests/test_health.py` updated — phase assertions to CCC-2C, test renamed
- [ ] `docs/verification-plan.md` updated — this checklist added
- [ ] No existing CCC-2A or CCC-2B scenario implementation file modified

### Lifecycle

- [ ] `POST /api/v1/comparison-sessions` → 201, `state: comparison_initiated`, `scenario_type: reference_pattern_comparison`
- [ ] Session has both `reference_event` (role `reference`, marker `pattern_alpha`) and `current_event` (role `current`, marker `pattern_beta`)
- [ ] Events have different IDs and different markers
- [ ] `POST /pattern-comparison` → 200, `state: comparison_recorded`, `comparison_result: different_from_reference`, `data_mode: synthetic_only`
- [ ] Annotation contains both `reference_pattern_marker: pattern_alpha` and `current_pattern_marker: pattern_beta`
- [ ] `GET /care-plan` → 200 from `comparison_recorded`, idempotent, no state change
- [ ] `GET /care-plan` → 200 from `observation_recorded` (idempotent)
- [ ] `GET /care-plan` → 200 from `resolved` (idempotent)
- [ ] `GET /care-plan` → 409 from `comparison_initiated`
- [ ] `POST /observations` → 201, `state: observation_recorded`, `attributed_to: caregiver`
- [ ] `GET /summary` → 200 from `observation_recorded`, exact approved wording, no state change
- [ ] `GET /summary` → 200 from `resolved`, idempotent
- [ ] `GET /summary` → 409 from `comparison_initiated` and `comparison_recorded`
- [ ] `POST /resolve` → 200, `state: resolved`
- [ ] After resolve: `POST /pattern-comparison` → 409, `POST /observations` → 409, `POST /resolve` → 409
- [ ] `GET /session` after full lifecycle → `audit_history` length 4, correct order

### Deterministic fourteen-condition rule

- [ ] `compare_synthetic_patterns()` raises `PatternComparisonError` for wrong reference role (condition 1)
- [ ] `compare_synthetic_patterns()` raises for wrong current role (condition 2)
- [ ] `compare_synthetic_patterns()` raises for wrong reference data mode (condition 3)
- [ ] `compare_synthetic_patterns()` raises for wrong current data mode (condition 4)
- [ ] `compare_synthetic_patterns()` raises for wrong reference event type (condition 5)
- [ ] `compare_synthetic_patterns()` raises for wrong current event type (condition 6)
- [ ] `compare_synthetic_patterns()` raises when reference consistency label is not `consistent` (condition 7)
- [ ] `compare_synthetic_patterns()` raises when current consistency label is not `consistent` (condition 8)
- [ ] `compare_synthetic_patterns()` raises for empty reference readings (condition 9)
- [ ] `compare_synthetic_patterns()` raises for empty current readings (condition 10)
- [ ] `compare_synthetic_patterns()` raises when reference reading marker mismatches declared marker (condition 11)
- [ ] `compare_synthetic_patterns()` raises when current reading marker mismatches declared marker (condition 12)
- [ ] `compare_synthetic_patterns()` raises when reference and current event IDs are equal (condition 13)
- [ ] `compare_synthetic_patterns()` raises when markers are equal (condition 14)
- [ ] Router translates error to HTTP 409 with approved neutral message
- [ ] State remains `comparison_initiated` after failure; no audit entry created; no annotation stored

### Care-plan identity

- [ ] `excerpt_id` = `DEMO-CP-COMPARISON-001`
- [ ] `version` = `1.0`
- [ ] `title` = `Pattern Comparison Record Format`
- [ ] `source_label` contains `NOT CLINICIAN-AUTHORED`
- [ ] `relevant_to` = `reference_pattern_comparison`
- [ ] `data_mode` = `synthetic_only`
- [ ] Content matches approved verbatim text exactly

### Observation contract

- [ ] Empty string (`""`) → 422
- [ ] Whitespace-only → 422
- [ ] More than 1000 characters → 422
- [ ] Text trimmed before validation; trimmed value stored verbatim
- [ ] `attributed_to` = `"caregiver"` on stored observation
- [ ] `data_mode` = `"synthetic_only"` on stored observation
- [ ] Observation text not rewritten or reinterpreted in any response

### Exact summary wording

- [ ] `reference_pattern_record` matches exactly: `A synthetic reference record was documented with pattern marker pattern_alpha across all demonstration readings.`
- [ ] `current_pattern_record` matches exactly: `A synthetic current record was documented with pattern marker pattern_beta across all demonstration readings.`
- [ ] `comparison_annotation_record` matches exactly: `The deterministic rule found that the current synthetic pattern marker is different from the synthetic reference pattern marker.`
- [ ] `record_review_points` contains exactly 4 approved strings in order
- [ ] `record_note` matches exactly: `This summary organizes synthetic demonstration information for the caregiver's records.`
- [ ] `caregiver_observation.attributed_to` = `"caregiver"`
- [ ] `caregiver_observation.text` matches submitted observation verbatim
- [ ] `care_plan_reference.excerpt_id` = `"DEMO-CP-COMPARISON-001"`

### Annotation wording

- [ ] `explanation` matches exactly: `The current synthetic pattern marker is different from the synthetic reference pattern marker. This is synthetic demonstration data only.`
- [ ] Annotation contains no observation prompt, recommendation, severity, alert, or clinical interpretation

### Repository isolation (eight directions)

- [ ] Comparison session ID not retrievable via `/api/v1/scenario-sessions/{id}` → 404
- [ ] Comparison session ID not retrievable via `/api/v1/routine-sessions/{id}` → 404
- [ ] CCC-2A session ID not retrievable via `/api/v1/comparison-sessions/{id}` → 404
- [ ] CCC-2B session ID not retrievable via `/api/v1/comparison-sessions/{id}` → 404
- [ ] `clear_all_comparison_sessions()` does not affect CCC-2A `_sessions`
- [ ] `clear_all_comparison_sessions()` does not affect CCC-2B `_routine_sessions`
- [ ] `clear_all_sessions()` does not affect CCC-2C `_comparison_sessions`
- [ ] `clear_all_routine_sessions()` does not affect CCC-2C `_comparison_sessions`

### Audit order and provenance

- [ ] After full lifecycle: 4 audit entries in order
- [ ] Entry 0: `event_type: comparison_session_created`, `actor: system`, `source: scenario_engine`, `from_state: null`, `to_state: comparison_initiated`
- [ ] Entry 1: `event_type: pattern_comparison_recorded`, `actor: system`, `source: deterministic_rule`, `from: comparison_initiated`, `to: comparison_recorded`
- [ ] Entry 2: `event_type: observation_recorded`, `actor: caregiver`, `source: caregiver_input`, `from: comparison_recorded`, `to: observation_recorded`
- [ ] Entry 3: `event_type: comparison_session_resolved`, `actor: caregiver`, `source: caregiver_action`, `from: observation_recorded`, `to: resolved`

### GET non-mutation

- [ ] `GET /care-plan` called twice: state unchanged, audit length unchanged
- [ ] `GET /summary` called twice: state unchanged, audit length unchanged
- [ ] `GET /session` does not add audit entries

### Safety-language audit (36-term scan)

No system-authored runtime content (generator output, annotation explanation, care-plan content and metadata, summary fields, runtime error details) contains any of: contact, healthcare team, healthcare professional, follow-up, appointment, expected range, normal, abnormal, safe, unsafe, diagnos, urgent, emergency, critical, treatment, prescribe, medication, atypical, divergence, baseline, expected pattern, outside, concerning, significant change, unusual, deviation, healthy, better, worse, improvement, deterioration, severity, threshold, score, recommend, advice.

- [ ] All 36 terms confirmed absent from all system-authored runtime strings

### Test count

- [ ] `pytest -q` reports 245 passed, 0 failed, 0 warnings
- [ ] `test_comparison_rules.py`: 31 tests (6 reference generator + 6 current generator + 1 cross-generator + 3 success + 14 failure + 1 safety)
- [ ] `test_comparison_endpoints.py`: 78 tests (5 creation + 3 retrieval + 8 isolation + 9 comparison + 9 care-plan + 8 observations + 14 summary + 6 resolution + 11 audit + 5 safety/schema)
- [ ] Existing 136 tests (CCC-0 through CCC-2B) continue to pass unchanged
- [ ] `test_health_implemented_phase_is_ccc2c` replaces `test_health_implemented_phase_is_ccc2b` (rename only)

### Secrets, encoding, and dependency review

- [ ] No API keys, passwords, tokens, or credentials in any new or modified file
- [ ] All new source files are valid UTF-8 with no encoding issues
- [ ] `backend/pyproject.toml` unchanged — no new dependencies added
- [ ] `.gitignore` unchanged

### Commit and merge gates

- [ ] `git diff --cached --check` clean (no whitespace errors)
- [ ] `git diff --cached --name-status` shows exactly 8 A and 5 M
- [ ] `git status --short` shows only the 13 staged files, nothing else
- [ ] Roland authorizes feature-branch commit before `git commit` is run
- [ ] Roland authorizes merge before `git merge --ff-only` is run
- [ ] Roland authorizes push (deferred)

---

## UI-0 Verification Checklist

### Backend additions

- [ ] `backend/app/main.py` — `_parse_cors_origins()` added, `CORSMiddleware` registered via `app.add_middleware()`
- [ ] `backend/tests/test_cors.py` — 9 tests: 6 parser unit tests + 3 CORS integration tests
- [ ] `backend/` test count: `pytest -q` reports `254 passed, 0 failed`

### CORS parser behavior

- [ ] `None` → `["http://localhost:3000"]`
- [ ] blank/whitespace → `["http://localhost:3000"]`
- [ ] valid comma-separated origins → trimmed, deduplicated, returned in first-occurrence order
- [ ] wildcard `*` → `ValueError` with "wildcard" in message
- [ ] non-http/https scheme → `ValueError` with "scheme" in message
- [ ] non-empty path component → `ValueError` with "path" in message

### CORS integration behavior

- [ ] GET with matching configured origin → `Access-Control-Allow-Origin` header present
- [ ] OPTIONS preflight with matching configured origin → CORS headers present
- [ ] GET with unconfigured origin → no `Access-Control-Allow-Origin` header matching that origin

### Frontend manifest (29 added files)

- [ ] `frontend/package.json`
- [ ] `frontend/tsconfig.json`
- [ ] `frontend/next.config.ts`
- [ ] `frontend/eslint.config.mjs`
- [ ] `frontend/vitest.config.mts`
- [ ] `frontend/vitest.setup.ts`
- [ ] `frontend/playwright.config.ts`
- [ ] `frontend/.env.local.example`
- [ ] `frontend/.gitignore`
- [ ] `frontend/app/layout.tsx`
- [ ] `frontend/app/page.tsx`
- [ ] `frontend/app/globals.css`
- [ ] `frontend/app/page.module.css`
- [ ] `frontend/lib/types/health.ts`
- [ ] `frontend/lib/health-validator.ts`
- [ ] `frontend/lib/health-client.ts`
- [ ] `frontend/components/SyntheticIdentityBanner.tsx`
- [ ] `frontend/components/SyntheticIdentityBanner.module.css`
- [ ] `frontend/components/HealthStatus.tsx`
- [ ] `frontend/components/HealthStatus.module.css`
- [ ] `frontend/__tests__/health-validator.test.ts`
- [ ] `frontend/__tests__/health-client.test.ts`
- [ ] `frontend/__tests__/HealthStatus.test.tsx`
- [ ] `frontend/__tests__/SyntheticIdentityBanner.test.tsx`
- [ ] `frontend/__tests__/page.test.tsx`
- [ ] `frontend/e2e/health-check.spec.ts`
- [ ] `frontend/package-lock.json`
- [ ] `frontend/next-env.d.ts`
- [ ] (screenshots excluded: `artifacts/` is gitignored)

### Modified files (6)

- [ ] `backend/app/main.py` — CORS additions only
- [ ] `.gitignore` — `artifacts/` added
- [ ] `CLAUDE.md` — current phase updated to UI-0
- [ ] `README.md` — UI-0 status, frontend setup, environment variables
- [ ] `docs/implementation-plan.md` — UI-0 phase definition added
- [ ] `docs/verification-plan.md` — this checklist added

### Five view states

- [ ] `loading` — renders "Connecting to demonstration system…"; no retry button
- [ ] `connected` — renders all five live backend fields; no retry button
- [ ] `backend_unavailable` — renders recovery message; retry button visible and operable
- [ ] `malformed_response` — renders message; retry button visible and operable
- [ ] `configuration_error` — renders configuration message; NO retry button

### Synthetic notice

- [ ] Exact text: `SYNTHETIC DEMONSTRATION DATA ONLY — NOT REAL PATIENT DATA.`
- [ ] Visible in every view state
- [ ] Not hidden from assistive technology
- [ ] Does not require interaction to reveal
- [ ] Not dismissible

### Accessibility automated

- [ ] axe scan: zero violations (verified in `axe_scan_reports_no_automatically_detectable_violations`)
- [ ] All interactive controls reachable by keyboard
- [ ] `role="status"` live region present and announces state changes

### Accessibility manual

- [ ] Tab order reaches retry button when visible
- [ ] Retry button activates with Enter and Space
- [ ] Visible focus ring on retry button
- [ ] Live region announces loading then connected (or error)
- [ ] Synthetic notice announced by screen reader
- [ ] Layout functional at 400% zoom
- [ ] Reduced-motion: no animation issues
- [ ] Desktop 1280×800 layout clean
- [ ] Mobile 375×812 layout clean

### Screenshots

- [ ] `artifacts/ui-0/ui0-desktop-loading.png` captured (1280×800)
- [ ] `artifacts/ui-0/ui0-desktop-connected.png` captured with live CCC-2C phase value (1280×800)
- [ ] `artifacts/ui-0/ui0-desktop-backend-unavailable.png` captured with retry button (1280×800)
- [ ] `artifacts/ui-0/ui0-mobile-loading.png` captured (375×812)
- [ ] `artifacts/ui-0/ui0-mobile-connected.png` captured (375×812)
- [ ] Screenshots not staged (in gitignored `artifacts/`)

### Safety-language review

No frontend-authored copy contains: diagnos, urgent, emergency, critical, normal, abnormal, safe, unsafe, warning (as clinical), alert (as clinical), treatment, medication, recommend, action required, contact healthcare.

### Test counts

- [ ] Backend: `254 passed, 0 failed` — `& ".\.venv\Scripts\python.exe" -m pytest -q`
- [ ] Frontend unit/component: `47 passed` — `npm.cmd run test`
  - health-validator.test.ts: 16 tests
  - health-client.test.ts: 9 tests
  - HealthStatus.test.tsx: 13 tests
  - SyntheticIdentityBanner.test.tsx: 5 tests
  - page.test.tsx: 4 tests
- [ ] Playwright e2e: `10 passed` — `npm.cmd run test:e2e`
- [ ] Total: 311 passed

### CI checks

- [ ] `npm.cmd run lint` — zero errors
- [ ] `npm.cmd run type-check` — zero errors
- [ ] `npm.cmd run build` — success

### Staged diff

- [ ] `git diff --cached --check` — clean (no whitespace errors)
- [ ] `git diff --cached --name-status` — exactly 29 A and 6 M (35 total)
- [ ] `git status --short` — exactly 35 staged files, nothing unstaged
- [ ] Screenshot files NOT staged (gitignored)

### Stop gate

- [ ] No commit, merge, push, or deployment performed
- [ ] UI-1 not started
- [ ] Roland reviews staged diff and screenshots before authorizing commit

---

## UI-1 Verification Checklist

### Manifest — New files (11)

- [x] `frontend/lib/types/routine.ts` — TypeScript domain types for CCC-2B (session, care plan, summary, fetch result unions, view state)
- [x] `frontend/lib/routine-validator.ts` — Three validators: `validateRoutineSession`, `validateRoutineCarePlanResponse`, `validateRoutineSummaryResponse`; `MalformedRoutineResponseError`
- [x] `frontend/lib/routine-client.ts` — Three fetch functions: `fetchRoutineSession`, `fetchRoutineCarePlan`, `fetchRoutineSummary`; mirrors health-client pattern; `cache: "no-store"`
- [x] `frontend/app/routine/[sessionId]/page.tsx` — Server component with async params; renders h1 "Session Review", safety line, and `<RoutineSessionWorkspace sessionId={sessionId} />`
- [x] `frontend/app/routine/[sessionId]/page.module.css` — Page layout; 320 px responsive collapse
- [x] `frontend/components/RoutineSessionWorkspace.tsx` — "use client"; async load via `performLoad().then(setViewState)` pattern; conditional section rendering; actor labels; `from_state: null` → "Session start"; session ID first 8 chars; `<time dateTime>` timestamps
- [x] `frontend/components/RoutineSessionWorkspace.module.css` — Component styles; 320 px responsive fieldRow collapse
- [x] `frontend/__tests__/routine-validator.test.ts` — 40 tests across all three validators
- [x] `frontend/__tests__/routine-client.test.ts` — 20 tests across all three fetch functions
- [x] `frontend/__tests__/RoutineSessionWorkspace.test.tsx` — 29 component tests including actor labels, audit rendering, retry behavior, prohibited-language check
- [x] `frontend/e2e/routine-session.spec.ts` — 20 Playwright tests including all four session states, 320 px reflow, retry recovery, axe scan

### Modified files (3)

- [x] `CLAUDE.md` — current phase updated to UI-1, test count 420
- [x] `README.md` — UI-1 status, UI-1 route documentation, roadmap updated
- [x] `docs/verification-plan.md` — this checklist added

### Route behavior

- [x] `GET /routine/<uuid>` — renders page with h1 "Session Review"
- [x] Safety line visible: "This synthetic demonstration supports review and does not replace caregiver or clinical judgment."
- [x] Session ID displayed as first 8 characters only (no full UUID exposed in UI)
- [x] Loading state: "Loading session..."
- [x] Backend unavailable: message + Retry connection button
- [x] Session not found: message + Retry connection button (retry may confirm external recreation)
- [x] Malformed response: message + Retry connection button
- [x] Configuration error: message only; NO retry button
- [x] `check_initiated`: Session + Signal Event + Audit History sections only
- [x] `consistency_assessed`: adds Consistency Check + Care Plan Reference sections
- [x] `observation_recorded`: adds Caregiver Note + Session Summary sections
- [x] `resolved`: all sections visible; 4 audit entries in order
- [x] Care plan secondary fetch failure → graceful "temporarily unavailable" message (no crash)
- [x] Summary secondary fetch failure → graceful "temporarily unavailable" message (no crash)

### Actor and transition display

- [x] `actor: "system"` → displays "IO System"
- [x] `actor: "caregiver"` → displays "Caregiver"
- [x] `from_state: null` → displays "Session start" in Audit History transition
- [x] Caregiver note attribution: "Recorded by Caregiver"

### Data fetch architecture

- [x] No Next.js API proxy; browser fetches directly from `NEXT_PUBLIC_API_BASE_URL`
- [x] Session fetch first; care-plan and summary fetched in parallel only when session state permits
- [x] No React Query, SWR, schema library, date library, or global state
- [x] No POST endpoint added to frontend; no state-changing frontend actions

### Safety-language review

No frontend-authored copy (status messages, section headings, field labels, attribution text) contains: diagnos, urgent, emergency, critical, normal, abnormal, safe, unsafe, warning (clinical), alert (clinical), treatment, medication, recommend, action required.

- [x] All prohibited terms confirmed absent from component output (verified by unit test `contains_no_prohibited_frontend_authored_language`)

### Accessibility

- [x] `role="status"` live region present on `RoutineSessionWorkspace`
- [x] All sections use `aria-labelledby` with matching heading IDs
- [x] Timestamps use `<time dateTime={iso}>` with locale-formatted display text
- [x] Retry button: `type="button"`, `aria-label`, keyboard operable (Enter and Space)
- [x] 320 px reflow: no horizontal overflow (verified by Playwright test)
- [x] axe scan: zero violations at `check_initiated` state (verified by Playwright test)
- [x] Synthetic notice visible on route (inherited from layout.tsx `SyntheticIdentityBanner`)

### Test counts

- [x] Backend: `254 passed, 0 failed` — unchanged from UI-0
- [x] Frontend unit/component: `136 passed` — `npm.cmd run test`
  - routine-validator.test.ts: 40 tests
  - routine-client.test.ts: 20 tests
  - RoutineSessionWorkspace.test.tsx: 29 tests
  - (UI-0 tests: 47 unchanged)
- [x] Playwright e2e: `30 passed` — `npm.cmd run test:e2e`
  - routine-session.spec.ts: 20 tests
  - health-check.spec.ts: 10 tests (unchanged)
- [x] Total: 420 passed

### Test matrix deviation

- Planning report listed test 24 as `does_not_show_retry_button_for_session_not_found_state`. Authorization text states "Retry may be shown because an in-memory fixture could be recreated externally." Test 24 implemented as `shows_retry_button_for_session_not_found_state` per authorization contract. Total count unchanged at 29.

### CI checks

- [x] `npm.cmd run lint` — zero errors
- [x] `npm.cmd run type-check` — zero errors
- [x] `npm.cmd run build` — success; route `/routine/[sessionId]` rendered as `ƒ (Dynamic)`

### Screenshots (unstaged, in gitignored `artifacts/`)

- [x] `artifacts/ui-1/01-check-initiated-desktop.png` — 1280×800
- [x] `artifacts/ui-1/02-check-initiated-mobile.png` — 375×812
- [x] `artifacts/ui-1/03-check-initiated-320px.png` — 320×900
- [x] `artifacts/ui-1/04-consistency-assessed-desktop.png` — 1280×800
- [x] `artifacts/ui-1/05-resolved-desktop.png` — 1280×800
- [x] `artifacts/ui-1/06-session-not-found.png` — 1280×800

### Unstaged diff

- [x] `git diff --name-status HEAD` shows no tracked-file regressions (only auto-generated `frontend/next-env.d.ts` modified)
- [x] `git status --short` shows exactly 11 untracked `??` files plus 3 modified doc files

### Stop gate

- [x] Implementation complete; nothing staged, committed, merged, or pushed
- [x] UI-2 not started
- [x] Roland reviews unstaged diff and screenshots before authorizing commit

---

## UI-2 Verification Checklist

### Manifest — Added files (13)

- [x] `frontend/lib/routine-mutation-validator.ts` — Four response validators (`validateCreateRoutineSessionResponse`, `validateConsistencyAssessmentResponse`, `validateRoutineObservationResponse`, `validateResolveRoutineSessionResponse`); reuses `validateRoutineSession` from `routine-validator.ts`; duplicates `requireObject`/`requireString` locally per no-shared-private-utility constraint
- [x] `frontend/lib/routine-mutation-client.ts` — Four POST functions (`createRoutineSession`, `runConsistencyAssessment`, `recordRoutineObservation`, `resolveRoutineSession`); discriminated union result types; `encodeURIComponent` on session IDs; no throws from client functions; network errors → `backend_unavailable`; 409 → `conflict`; 404 → `session_not_found`
- [x] `frontend/app/routine/page.tsx` — Server component; renders h1 "New Demonstration Session", safety line, and `<RoutineLandingWorkspace />`
- [x] `frontend/app/routine/page.module.css` — Page layout styles (`.main`, `.heading`, `.safetyLine`)
- [x] `frontend/components/RoutineLandingWorkspace.tsx` — "use client"; `createRoutineSession()` on button click; `useRef(false)` in-flight guard against duplicate POSTs; `router.push` to session page on success; error states: backend unavailable, configuration error, malformed response; button shows "Starting..." while pending
- [x] `frontend/components/RoutineLandingWorkspace.module.css` — Component styles (`.workspace`, `.startButton`, `.description`, `.errorMessage`)
- [x] `frontend/components/ObservationForm.tsx` — "use client"; `useId()` for accessible label/textarea association; client-side validation: empty, whitespace-only, exceeds 1000 characters; 1000-character live count; `recordRoutineObservation()` on submit; `useRef(false)` in-flight guard; `aria-invalid`, `aria-describedby`, `aria-live="off"` character count; button shows "Recording..." while pending
- [x] `frontend/components/ObservationForm.module.css` — Component styles; `[aria-invalid="true"]` border-color highlight; 320 px reflow (`box-sizing: border-box`)
- [x] `frontend/__tests__/routine-mutation-validator.test.ts` — 32 tests across all four validators
- [x] `frontend/__tests__/routine-mutation-client.test.ts` — 28 tests across all four mutation functions
- [x] `frontend/__tests__/RoutineLandingWorkspace.test.tsx` — 14 tests including in-flight guard, success redirect, all error states
- [x] `frontend/__tests__/ObservationForm.test.tsx` — 20 tests including validation, character count, in-flight guard, accessible label association
- [x] `frontend/e2e/routine-caregiver-actions.spec.ts` — 22 Playwright tests: landing page (4), start new session (3), run consistency check (4), record observation (5), close session record (3), axe scans (3)

### Modified files (8)

- [x] `frontend/components/RoutineSessionWorkspace.tsx` — Adds `MutationActionState` type; imports `runConsistencyAssessment`, `resolveRoutineSession`, `ObservationForm`; `useRef(false)` in-flight refs for consistency and close actions; `handleMutationRefresh` callback (resets both action states + re-triggers session load); `handleRunConsistencyCheck`, `handleCloseSession`, `handleObservationSuccess` callbacks; consistency check action section (visible at `check_initiated` only); `ObservationForm` (visible at `consistency_assessed` when assessment non-null); close session action section (visible at `observation_recorded` only)
- [x] `frontend/lib/types/routine.ts` — Adds `RoutineConsistencyAssessmentResponse`, `RoutineObservationResponse`, `RoutineResolveResponse`; four mutation result discriminated unions (`CreateSessionMutationResult`, `ConsistencyAssessmentMutationResult`, `ObservationMutationResult`, `ResolveMutationResult`)
- [x] `frontend/__tests__/RoutineSessionWorkspace.test.tsx` — 10 new action tests (consistency button visibility, disabled-while-pending, success refetch, ObservationForm conditional, observation success callback, close button visibility, disabled-while-pending, success refetch, network-uncertainty message, not-found message); fixed `/consistency check/i` selector to `"Consistency Check"` exact match to avoid false match against new "Run Consistency Check" heading
- [x] `CLAUDE.md` — current phase updated to UI-2; test count updated to 546
- [x] `README.md` — UI-2 status; UI-2 route documentation; exclusions updated; roadmap updated (UI-1 Complete, UI-2 Implemented)
- [x] `docs/verification-plan.md` — this checklist added

**Accepted deviations (not in original approved manifest; accepted by reconciliation gate):**

- [x] `frontend/components/RoutineSessionWorkspace.module.css` — Adds `.actionButton` (44 px min-height, hover, focus-visible, disabled styles) and `.actionMessage` classes referenced by `RoutineSessionWorkspace.tsx`; purely additive (0 existing classes altered); not in original manifest because the manifest listed only the `.tsx` file, but the CSS companion is an implicit necessity
- [x] `frontend/e2e/routine-session.spec.ts` — Single selector narrowed from `/consistency check/i` to `"Consistency Check"` (exact: true) to prevent false match against the new "Run Consistency Check" action heading introduced in UI-2; assertion value (`toBe(0)`) and test intent unchanged; no assertion weakened

### Route behavior

- [x] `GET /routine` — static landing page; h1 "New Demonstration Session"; "Start New Session" button; safety framing text
- [x] `POST /api/v1/routine-sessions` triggered on button click; button shows "Starting..." while pending; disabled during POST
- [x] Successful POST → `router.push` to `/routine/<session-id>`; no intermediate polling; authoritative state from GET
- [x] Landing page backend unavailable → error message; no silent retry
- [x] Landing page configuration error → error message
- [x] Landing page malformed response → error message
- [x] `GET /routine/<session-id>` — session workspace with all UI-1 display sections
- [x] `check_initiated` → "Run Consistency Check" action section visible; `POST /consistency-assessment` on button click
- [x] After consistency-assessment POST → `handleMutationRefresh` refetches session; page advances to `consistency_assessed`
- [x] `consistency_assessed` → ObservationForm visible; "Run Consistency Check" action section absent
- [x] After observation POST → `handleMutationRefresh` refetches session; page advances to `observation_recorded`
- [x] `observation_recorded` → "Close Session Record" action section visible; ObservationForm absent
- [x] After resolve POST → `handleMutationRefresh` refetches session; page advances to `resolved`
- [x] `resolved` → no action sections visible

### Mutation behavior

- [x] All four mutations are explicit: require a discrete user button press
- [x] No mutation is automatic, optimistic, or silently retried
- [x] `useRef(false)` in-flight guard prevents duplicate POSTs before React re-render
- [x] On `success`: refetch authoritative backend state; update view to new session snapshot
- [x] On `conflict` (409): trigger `handleMutationRefresh` (reset both action states + refetch)
- [x] On `backend_unavailable`: show non-retrying message; offer GET-only page refresh; do NOT re-POST
- [x] On `session_not_found` (404): show "no longer available" message
- [x] Button disabled and copy changes to "…ing" while POST is in flight

### WCAG 2.2 AA

- [x] ObservationForm: `useId()` generates stable label/textarea `for`/`id` association
- [x] ObservationForm: `aria-invalid="true"` set on textarea when validation error present
- [x] ObservationForm: `aria-describedby` links textarea to validation error message
- [x] ObservationForm: character count live region uses `aria-live="off"` (updates on change, not intrusive)
- [x] Action buttons: `min-height: 44px` (WCAG 2.5.8 touch target)
- [x] Action buttons: `:focus-visible` outline (2 px, `--color-focus-ring`, 2 px offset)
- [x] ObservationForm CSS: `box-sizing: border-box` ensures 320 px reflow without horizontal scroll
- [x] axe scan: zero violations at `/routine` landing page
- [x] axe scan: zero violations at `check_initiated` session page
- [x] axe scan: zero violations at `consistency_assessed` session page (ObservationForm visible)

### Safety-language review

- [x] No mutation UI copy (button labels, action headings, status messages) contains: diagnos, urgent, emergency, critical, normal, abnormal, safe, unsafe, warning (clinical), alert (clinical), treatment, medication, recommend, action required
- [x] Landing page safety line: "This synthetic demonstration supports review and does not replace caregiver or clinical judgment."
- [x] No caregiver observation text is reinterpreted, annotated, or modified before storage

### Test counts

- [x] Backend: `254 passed, 0 failed` — unchanged from UI-0 and UI-1
- [x] Frontend unit/component: `240 passed` — `npm.cmd run test`
  - (UI-0 tests: 47 unchanged)
  - routine-validator.test.ts: 40 tests (UI-1, unchanged)
  - routine-client.test.ts: 20 tests (UI-1, unchanged)
  - RoutineSessionWorkspace.test.tsx: 39 tests (29 UI-1 + 10 UI-2 additions)
  - routine-mutation-validator.test.ts: 32 tests (UI-2)
  - routine-mutation-client.test.ts: 28 tests (UI-2)
  - RoutineLandingWorkspace.test.tsx: 14 tests (UI-2)
  - ObservationForm.test.tsx: 20 tests (UI-2)
- [x] Playwright e2e: `52 passed` — `npm.cmd run test:e2e`
  - health-check.spec.ts: 10 tests (UI-0, unchanged)
  - routine-session.spec.ts: 20 tests (UI-1, unchanged)
  - routine-caregiver-actions.spec.ts: 22 tests (UI-2)
- [x] Total: 546 passed

### CI checks

- [x] `npm.cmd run lint` — zero errors
- [x] `npm.cmd run type-check` — zero errors
- [x] `npm.cmd run build` — success; `/routine` rendered as static, `/routine/[sessionId]` rendered as `ƒ (Dynamic)`

### Unstaged diff

- [x] `git diff --name-status HEAD` shows no tracked-file regressions
- [x] `git status --short` shows exactly 13 untracked `??` files plus 8 modified files = 21 total changed paths
- [x] `git diff --cached` is empty (nothing staged)

### Stop gate

- [x] Implementation complete; nothing staged, committed, merged, or pushed
- [x] UI-3 not started
- [x] Roland reviews unstaged diff before authorizing staging and commit
