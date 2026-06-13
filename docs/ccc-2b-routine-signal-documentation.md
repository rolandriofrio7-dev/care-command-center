# CCC-2B: Routine Signal Documentation Scenario

## Purpose

CCC-2B is the second complete domain-behavior vertical slice for IO, implemented within the Care Command Center backend.

It proves a caregiver-initiated routine documentation workflow that records and assesses only the internal consistency of a synthetic routine snapshot, preserves caregiver-authored observations, and resolves without uncertainty, alerting, tasks, recovery behavior, or medical interpretation.

This document is the implementation record for CCC-2B. It describes verified behavior only. All described endpoints, states, and behaviors are implemented and tested.

---

## What this phase proves

- A second, independent deterministic lifecycle can be built alongside CCC-2A without shared state, shared session storage, or premature abstraction
- A flat-prefixed module structure (`routine_*.py`) is sufficient for scenario isolation at the file level
- A deterministic rule can genuinely inspect its input and raise a typed exception on malformed input without returning a partial result
- GET operations that do not advance state and do not append audit entries can be proven at the test level
- Caregiver-authored observations can be stored, attributed, and surfaced in a summary without medical reinterpretation
- An independent append-only audit trail of exactly four entries describes the complete lifecycle with actor and source provenance
- The `AuditEntry` model imported from `models.py` is verified reusable across scenarios with no modification

---

## What this phase does NOT prove

- Production persistence (sessions are in-memory only; a server restart clears all sessions)
- Production concurrency (no concurrency guarantees)
- Frontend or user-interface behavior (no frontend)
- AI explanation (no AI provider)
- Hardware or ring integration (deferred to CCC-6)
- Clinical validation (all data is synthetic demonstration data)
- Real caregiver use (this is a development demonstration)

---

## Safety boundaries

All data in this phase is synthetic demonstration data. The system:

- Does not process real patient or infant information
- Does not make diagnostic determinations
- Does not assess safety, urgency, or severity
- Does not give treatment, medication, or follow-up guidance
- Does not fabricate clinician identities
- Does not embed numerical clinical thresholds
- Does not use the word "consistent" to imply health, normality, or medical reliability

The deterministic rule may only conclude that every provided synthetic reading carries the approved consistent-pattern label. It may not conclude anything about an infant's health.

---

## Scenario identifier

`routine_signal_documentation`

Applied to `scenario_type` on the session model, `relevant_to` on the care-plan excerpt, all test names, and this document.

---

## In-memory storage

CCC-2B uses a module-level Python dictionary (`_routine_sessions` in `backend/app/scenarios/routine_repository.py`) as its session store.

This dictionary is completely independent from CCC-2A's `_sessions` in `repository.py`. The two stores share no keys, no state, and no imports from each other. Clearing one does not affect the other.

Sessions are ephemeral:
- A server restart clears all sessions
- Tests call `clear_all_routine_sessions()` (not `clear_all_sessions()`) before each test
- No session expiration is implemented
- No persistence mechanism exists

---

## Four-state lifecycle

| State | Meaning |
|---|---|
| `check_initiated` | Session created; synthetic routine snapshot event available |
| `consistency_assessed` | Consistency assessment completed; readings assessed as consistent |
| `observation_recorded` | Caregiver observation submitted and stored verbatim |
| `resolved` | Session closed by caregiver |

### Allowed transitions

```
check_initiated       --(POST consistency-assessment)--> consistency_assessed
consistency_assessed  --(POST observations)-----------> observation_recorded
observation_recorded  --(POST resolve)-----------------> resolved
```

All other state-advancing calls return HTTP 409 with current state and expected state in the detail.

### Idempotent operations (no state change, no audit entry)

```
GET /api/v1/routine-sessions/{id}               any state
GET /api/v1/routine-sessions/{id}/care-plan     consistency_assessed and later
GET /api/v1/routine-sessions/{id}/summary       observation_recorded and resolved
```

---

## Endpoint inventory

All endpoints are mounted at the `/api/v1` prefix in `main.py`. Tag: `CCC-2B Routine Scenario`.

```
Method  Path                                                              Status codes
POST    /api/v1/routine-sessions                                          201, 422
GET     /api/v1/routine-sessions/{session_id}                            200, 404
POST    /api/v1/routine-sessions/{session_id}/consistency-assessment      200, 404, 409
GET     /api/v1/routine-sessions/{session_id}/care-plan                  200, 404, 409
POST    /api/v1/routine-sessions/{session_id}/observations               201, 404, 409, 422
GET     /api/v1/routine-sessions/{session_id}/summary                    200, 404, 409
POST    /api/v1/routine-sessions/{session_id}/resolve                    200, 404, 409
```

---

## Deterministic rule contract

```python
assess_routine_consistency(event: RoutineSnapshotEvent) -> RoutineConsistencyAssessment
```

Verifies in order:

1. `event.event_type == RoutineEventType.routine_snapshot`
2. `event.data_mode == "synthetic_only"`
3. `event.readings` is non-empty
4. Every reading has `label == RoutineReadingLabel.consistent`

All four conditions must pass. Only then returns `RoutineConsistencyLabel.consistent`.

If any condition fails, raises `RoutineConsistencyAssessmentError`.

The function is pure (no side effects, no repository access).

---

## Failure behavior

`routine_router.py` catches `RoutineConsistencyAssessmentError` and returns HTTP 409:

```
Routine consistency assessment could not be completed for this synthetic demonstration event.
```

On failure:
- Session state remains `check_initiated`
- No `RoutineConsistencyAssessment` is stored
- No audit entry is created
- `GET /care-plan` returns 409 (state unavailable)
- `POST /observations` returns 409 (state unavailable)
- `POST /resolve` returns 409 (state unavailable)

The normal API-created event (`generate_routine_snapshot_event()`) always satisfies all four rule conditions. Failure paths exist for defensive correctness, not as a second product lifecycle.

---

## Care-plan excerpt

```
excerpt_id:   DEMO-CP-ROUTINE-001
version:      1.0
title:        Routine Documentation Format
source_label: SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED
relevant_to:  routine_signal_documentation
data_mode:    synthetic_only
```

Content includes no contact instructions, healthcare-team references, expected ranges, positioning instructions, or action guidance. It demonstrates only a documentation format structure.

---

## Summary contract

Model: `RoutineSummary` in `routine_models.py`

Fields: `summary_id`, `session_id`, `routine_signal_record`, `consistency_assessment`, `caregiver_observation`, `care_plan_reference`, `record_review_points`, `record_note`, `data_mode`, `generated_at`

Exact approved wording:

- `routine_signal_record`: `A synthetic routine snapshot was recorded with a consistent pattern across the demonstration readings.`
- `consistency_assessment`: `The deterministic rule found that every provided synthetic reading used the approved consistent-pattern label.`
- `record_review_points` (4 items):
  1. `Approximate time and duration are available in the routine record.`
  2. `Synthetic monitoring context is attached.`
  3. `The caregiver observation is preserved verbatim and attributed to the caregiver.`
  4. `The synthetic care-plan reference is attached.`
- `record_note`: `This summary organizes synthetic demonstration information for the caregiver's records.`

Summary is available from `observation_recorded` and `resolved`. Repeated GETs may generate a new `summary_id` and `generated_at`; all substantive fields are stable.

---

## Audit contract

The `AuditEntry` model is imported from `app.scenarios.models` (reusable, unchanged). Synthetic provenance is established by the enclosing `RoutineScenarioSession.data_mode == "synthetic_only"`, not by per-entry `data_mode`.

| # | event_type | actor | source_description | from_state | to_state |
|---|---|---|---|---|---|
| 1 | `routine_session_created` | `system` | `scenario_engine` | `null` | `check_initiated` |
| 2 | `signal_consistency_assessed` | `system` | `deterministic_rule` | `check_initiated` | `consistency_assessed` |
| 3 | `observation_recorded` | `caregiver` | `caregiver_input` | `consistency_assessed` | `observation_recorded` |
| 4 | `routine_session_resolved` | `caregiver` | `caregiver_action` | `observation_recorded` | `resolved` |

A complete lifecycle produces exactly 4 audit entries. GET operations produce no audit entries. A failed consistency assessment produces no audit entry.

---

## Repository isolation

`routine_repository.py` is independent:
- Module-level dict: `_routine_sessions` (not `_sessions`)
- Functions: `create_routine_session`, `get_routine_session`, `save_routine_session`, `clear_all_routine_sessions`
- No import from `backend/app/scenarios/repository.py`
- `routine_router.py` imports nothing from CCC-2A's router, rules, content, or repository

---

## Shared components (reused from `models.py` without modification)

- `AuditEntry` — `from_state` and `to_state` are `Optional[str]`; accepts CCC-2B state strings
- `AuditActor` — `system` and `caregiver` values are generic
- `Observation` — trim, 1–1000 chars, verbatim storage, `attributed_to: "caregiver"`
- `RecordObservationRequest` — field validator with trim logic
- `CaregiverObservationRef` — generic sub-model used in `RoutineSummary`
- `CarePlanReference` — generic sub-model used in `RoutineSummary`
- `CarePlanExcerpt` — used by `routine_content.py`

`models.py` was not modified.

---

## Known limitations

1. **No persistence**: Sessions are lost on server restart.
2. **No concurrency guarantees**: The in-memory dictionary is not thread-safe.
3. **No task or alert behavior**: The routine documentation scenario does not generate tasks or alerts by design.
4. **No session expiration**: Sessions remain in memory until the server restarts or `clear_all_routine_sessions()` is called.
5. **Summary is template-driven**: The summary text is composed from fixed strings defined in `_build_routine_summary()`; it is not dynamically generated.
6. **Two scenarios, no shared engine**: No abstract scenario engine or generic lifecycle runner has been introduced. Deferred until three scenarios confirm the pattern.

---

## File manifest

**New files (8):**
- `docs/ccc-2b-routine-signal-documentation.md` — this file
- `backend/app/scenarios/routine_models.py` — all CCC-2B domain enums, models, exception, and response models
- `backend/app/scenarios/routine_rules.py` — `generate_routine_snapshot_event()` and `assess_routine_consistency()`
- `backend/app/scenarios/routine_content.py` — `ROUTINE_CHECK_CARE_PLAN_EXCERPT`
- `backend/app/scenarios/routine_repository.py` — independent `_routine_sessions` dict and four CRUD functions
- `backend/app/scenarios/routine_router.py` — 7 endpoints, local helpers, `_build_routine_summary()`
- `backend/tests/test_routine_rules.py` — 11 deterministic-rule tests
- `backend/tests/test_routine_endpoints.py` — 62 endpoint integration tests

**Modified files (5):**
- `CLAUDE.md` — current phase to CCC-2B, test count updated, reading order updated
- `README.md` — CCC-2B status, 7 routine endpoints listed, non-diagnostic boundaries noted
- `backend/app/main.py` — `routine_router` mounted; `implemented_phase` → `"CCC-2B"`
- `backend/tests/test_health.py` — phase assertions updated to `"CCC-2B"`; `test_health_implemented_phase_is_ccc2a` renamed to `test_health_implemented_phase_is_ccc2b`
- `docs/verification-plan.md` — CCC-2B checklist added

---

## Test inventory

### `test_routine_rules.py` — 11 tests

1. `test_generate_routine_snapshot_event_has_synthetic_data_mode`
2. `test_generate_routine_snapshot_event_type_is_routine_snapshot`
3. `test_generate_routine_snapshot_event_readings_are_non_empty`
4. `test_generate_routine_snapshot_all_readings_have_consistent_label`
5. `test_consistency_assessment_of_valid_event_returns_consistent`
6. `test_consistency_assessment_result_has_synthetic_data_mode`
7. `test_consistency_assessment_contains_no_prohibited_language`
8. `test_consistency_assessment_raises_on_empty_readings`
9. `test_consistency_assessment_raises_on_wrong_event_type`
10. `test_consistency_assessment_raises_when_reading_label_is_not_consistent`
11. `test_consistency_assessment_raises_on_wrong_data_mode`

### `test_routine_endpoints.py` — 62 tests

Session creation (5), session identity (2), repository isolation (3), consistency assessment (8), care plan (9), observations (8), summary (14), resolution (5), audit (7), cross-cutting (1).

**Count note:** The authorization specified 60 endpoint tests (134 total). Actual count is 62 (136 total). The two additional tests are `test_routine_empty_observation_returns_422` (which covers the truly empty string `""` case, distinct from the whitespace-only `"   "` case in `test_routine_whitespace_only_observation_returns_422`) and `test_routine_observation_text_trimmed_and_preserved_verbatim` (which covers both trim-before-storage and verbatim-preservation in a single compound test and cannot be split without losing one assertion). Neither test was consolidated because both cover meaningful, non-redundant behavior. Roland must approve consolidation if the 60-endpoint target is required.

---

## Continuation notes for future sessions

- CCC-2C must not begin without Roland's explicit approval
- The deferred abstraction rule holds: shared helpers (`_require_session`, `_require_state`, `_append_audit`) are re-implemented locally in each router. Extract only after CCC-2C confirms the pattern is stable across three concrete scenarios
- The `_PROHIBITED` safety-language list is currently local to each test file. Move to `conftest.py` only after CCC-2C duplicates it
- `routine_router.py` must not import from `repository.py`, `rules.py`, or `content.py` — verify before any future modification
- No file in the `scenarios` package is shared between scenarios except `models.py` shared-safe components (`AuditEntry`, `AuditActor`, `Observation`, `RecordObservationRequest`, `CaregiverObservationRef`, `CarePlanReference`, `CarePlanExcerpt`)
