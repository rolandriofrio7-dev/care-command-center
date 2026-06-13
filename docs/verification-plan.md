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
