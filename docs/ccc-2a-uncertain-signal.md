# CCC-2A: Uncertain Signal Quality Scenario

## Purpose

CCC-2A is the first complete domain-behavior vertical slice for IO, implemented within the Care Command Center backend.

It proves one deterministic synthetic workflow: how uncertain signal quality becomes reviewable, attributable, and resolvable through explicit caregiver action — without producing medical interpretation.

This document is the implementation record for CCC-2A. It describes the verified behavior, not aspirational behavior. All described endpoints, states, and behaviors are implemented and tested.

---

## What this phase proves

- A deterministic in-memory scenario lifecycle can complete end-to-end through an explicit-action API
- Synthetic signal events can be qualified by a deterministic rule without producing medical conclusions
- Caregiver-authored content can be stored, attributed, and surfaced separately from system-authored content
- An append-only audit trail preserves every state-changing event in order with actor and source provenance
- GET operations can return information without advancing state or creating audit entries
- The system can be safely explored without producing diagnostic, urgency, or treatment output

---

## What this phase does NOT prove

- Production persistence (sessions are in-memory only; a server restart clears all sessions)
- Production concurrency (no concurrency guarantees are made)
- Frontend or user-interface behavior (no frontend exists in CCC-2A)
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
- Does not give treatment or medication guidance
- Does not fabricate clinician identities
- Does not embed numerical clinical thresholds

The deterministic rule may only conclude that the demonstration signal is stable, inconsistent, uncertain, or not currently reliable enough to present confidently. It may not conclude anything about an infant's health.

---

## In-memory storage

CCC-2A uses a module-level Python dictionary (`_sessions` in `backend/app/scenarios/repository.py`) as its session store.

Sessions are ephemeral:
- A server restart clears all sessions
- Tests must call `clear_all_sessions()` before each test to prevent cross-test contamination
- No session expiration is implemented
- No persistence mechanism exists

---

## Approved lifecycle (12 steps + audit)

| Step | Action | Actor | State after |
|------|--------|-------|-------------|
| 1 | Create session; initial stable signal event generated | POST | `initial_stable_presented` |
| 2 | Explicitly advance; uncertain event and task created | POST advance | `uncertain_presented` |
| 3 | Assess signal reliability | POST quality-assessment | `quality_assessed` |
| 4 | View synthetic care-plan record | GET care-plan (idempotent) | unchanged |
| 5 | Record caregiver observation | POST observations | `observation_recorded` |
| 6 | Acknowledge the generated task | POST tasks/{id}/acknowledge | `task_acknowledged` |
| 7 | Explicitly advance again; later stable event generated | POST advance | `later_stable_presented` |
| 8 | View structured contact-preparation summary | GET summary (idempotent) | unchanged |
| 9 | Resolve the demonstration session | POST resolve | `resolved` |
| 10 | Retrieve full session state including audit history | GET session | unchanged |
| 11 | Invalid transitions return HTTP 409 at any state | — | unchanged |
| 12 | Append-only audit history preserves all state-changing events in order | — | — |

---

## State machine

### States

```
initial_stable_presented   Session created; initial stable synthetic event available
uncertain_presented        First advance called; uncertain synthetic event and task available
quality_assessed           Quality assessment run; signal reliability assessed as uncertain
observation_recorded       Caregiver observation submitted and stored verbatim
task_acknowledged          Caregiver acknowledged the placement-check task
later_stable_presented     Second advance called; later stable synthetic event available
resolved                   Session closed by caregiver
```

### Allowed transitions

```
initial_stable_presented  --(POST advance)-----------------> uncertain_presented
uncertain_presented       --(POST quality-assessment)-------> quality_assessed
quality_assessed          --(POST observations)-------------> observation_recorded
observation_recorded      --(POST tasks/{id}/acknowledge)--> task_acknowledged
task_acknowledged         --(POST advance)-----------------> later_stable_presented
later_stable_presented    --(POST resolve)-----------------> resolved
```

All other state-advancing calls return HTTP 409 with the current state and expected state named in the detail.

### Idempotent operations (no state change, no audit entry)

```
GET /api/v1/scenario-sessions/{id}           any state
GET /api/v1/scenario-sessions/{id}/care-plan quality_assessed and later
GET /api/v1/scenario-sessions/{id}/summary   later_stable_presented and resolved
```

---

## Endpoint inventory

All scenario endpoints are mounted at the `/api/v1` prefix in `main.py`. The health endpoint remains at `/health` (no version prefix, locked by CCC-1).

```
Method  Path                                                        Status codes
POST    /api/v1/scenario-sessions                                   201, 422
GET     /api/v1/scenario-sessions/{session_id}                      200, 404
POST    /api/v1/scenario-sessions/{session_id}/advance              200, 404, 409
POST    /api/v1/scenario-sessions/{session_id}/quality-assessment   200, 404, 409
GET     /api/v1/scenario-sessions/{session_id}/care-plan            200, 404, 409
POST    /api/v1/scenario-sessions/{session_id}/observations         201, 404, 409, 422
POST    /api/v1/scenario-sessions/{session_id}/tasks/{task_id}/acknowledge  200, 404, 409
GET     /api/v1/scenario-sessions/{session_id}/summary              200, 404, 409
POST    /api/v1/scenario-sessions/{session_id}/resolve              200, 404, 409
```

---

## Audit contract

Every audit entry records:

- `entry_id` — UUID, unique per entry
- `event_type` — named from the approved list below
- `actor` — `"system"` or `"caregiver"`
- `source_description` — `"scenario_engine"`, `"caregiver_action"`, `"deterministic_rule"`, or `"caregiver_input"`
- `from_state` — state before the event (`null` for `session_created`)
- `to_state` — state after the event
- `occurred_at` — UTC datetime

### Approved audit event types (state-changing only)

```
session_created                  actor: system    source: scenario_engine
signal_advanced_to_uncertain     actor: caregiver source: caregiver_action
signal_quality_assessed          actor: system    source: deterministic_rule
observation_recorded             actor: caregiver source: caregiver_input
task_acknowledged                actor: caregiver source: caregiver_input
signal_advanced_to_stable_final  actor: caregiver source: caregiver_action
session_resolved                 actor: caregiver source: caregiver_input
```

GET operations do not create audit entries.

---

## Caregiver observation contract

Observation text submitted via `POST .../observations`:

- Is trimmed before validation (leading/trailing whitespace removed)
- Is rejected with HTTP 422 if empty or whitespace-only after trim
- Is rejected with HTTP 422 if more than 1000 characters after trim
- Is stored verbatim (trimmed value preserved exactly as submitted)
- Carries `attributed_to: "caregiver"` in the observation record and the summary
- Is never rewritten, reinterpreted, or presented as system-authored content

---

## Synthetic care-plan record

The care-plan excerpt is a static demonstration record defined in `content.py`:

```
excerpt_id:   "DEMO-CP-PLACEMENT-001"
version:      "1.0"
title:        "Sensor Placement Guidance"
source_label: "SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED"
relevant_to:  "inconsistent_signal_pattern"
data_mode:    "synthetic_only"
```

The content is not real clinical guidance. It does not contain medical thresholds, urgency language, or treatment direction. It refers the reader to contact their healthcare team for clinical questions.

---

## Known limitations

1. **No persistence**: Sessions are lost on server restart. This is expected behavior for CCC-2A.
2. **No concurrency guarantees**: The in-memory dictionary is not thread-safe. Not a production concern at this stage.
3. **Single scenario type**: Only `uncertain_signal` exists. CCC-2B adds the second scenario.
4. **One task per session**: The scenario always generates exactly one placement-check task.
5. **No session expiration**: Sessions remain in memory until the server restarts or `clear_all_sessions()` is called.
6. **Summary is template-driven**: The summary text is composed from deterministic templates, not from a dynamic language model.

---

## File manifest for this phase

**New files (9):**
- `docs/ccc-2a-uncertain-signal.md` — this file
- `backend/app/scenarios/__init__.py` — package marker
- `backend/app/scenarios/models.py` — all domain and response models
- `backend/app/scenarios/rules.py` — pure deterministic generator and assessment functions
- `backend/app/scenarios/content.py` — static synthetic care-plan excerpt
- `backend/app/scenarios/repository.py` — in-memory session store
- `backend/app/scenarios/router.py` — FastAPI APIRouter with all 9 scenario endpoints
- `backend/tests/test_scenario_rules.py` — 8 rules unit tests
- `backend/tests/test_scenario_endpoints.py` — 46 endpoint integration tests

**Modified files (4):**
- `CLAUDE.md` — updated phase and reading order
- `README.md` — updated status and implemented capability
- `backend/app/main.py` — added router; updated implemented_phase to CCC-2A
- `backend/tests/test_health.py` — updated phase assertions from CCC-1 to CCC-2A

---

## Shared and scenario-specific boundaries

This section records which CCC-2A components are reusable for future scenarios and which are scenario-specific by design. Reuse must be demonstrated by concrete implementations, not assumed from naming.

### Reusable now

The following components are verified reusable based on direct inspection of their type annotations. All are in `backend/app/scenarios/models.py` unless noted.

- **Caregiver observation contract** — `Observation` model and `RecordObservationRequest` validator. Trim, 1–1000 chars, verbatim storage, `attributed_to: "caregiver"`. Fields are scenario-neutral. All scenarios must enforce the same observation constraints.
- **Task model** — `Task` and `TaskStatus`. `task_type` is a plain `str`, allowing different scenarios to produce different task types without model changes.
- **`AuditActor` enum** — `system` and `caregiver` values are generic across scenarios.
- **`AuditEntry` model** — after the type correction in the CCC-2A closeout phase, `from_state` and `to_state` are `Optional[str]`, removing the CCC-2A `SessionState` dependency. `AuditEntry` can represent audit events from any scenario.
- **`CarePlanExcerpt` model** — all fields are scenario-neutral. Each scenario provides its own excerpt constant in its own `content.py` or equivalent.
- **`CaregiverObservationRef`, `CarePlanReference`** — generic sub-models with no scenario-specific dependencies.
- **Data-mode convention** — `data_mode: "synthetic_only"` is required on all domain objects in all scenarios.
- **Caregiver-attribution convention** — `attributed_to: "caregiver"` is required on all caregiver-authored content.
- **GET non-mutation principle** — GET endpoints must not change state and must not add audit entries. This applies to all scenarios.
- **In-memory repository pattern** — `repository.py` (`create_session`, `get_session`, `save_session`, `clear_all_sessions`) stores `ScenarioSession` objects. Reusable for CCC-2A sessions only. Future scenarios that define their own session models define their own repositories using the same pattern.

### Scenario-specific

The following components are specific to the uncertain-signal-quality scenario. They must not be imported by CCC-2B as shared infrastructure.

- **`SessionState` enum** — all 7 values carry uncertain-signal narrative semantics. CCC-2B defines its own state enum.
- **`SignalEventType`, `SignalQualityLabel`, `QualityLabel` enums** — all tied to signal-quality presentation and assessment.
- **`SyntheticSignalEvent` model** — references `SignalEventType` and `SignalQualityLabel`.
- **`QualityAssessment` model** — references `QualityLabel`; `observation_prompt` field is appropriate for placement-check scenarios, not all scenarios.
- **`ScenarioSession` model** — `state: SessionState` and `current_signal_event: SyntheticSignalEvent` bind it to CCC-2A types. CCC-2B defines `RoutineScenarioSession` in `routine_models.py`.
- **`Summary` model** — field names `signal_description` and `quality_assessment_summary` carry signal-quality semantics. CCC-2B defines a scenario-specific summary model.
- **All response models** (`AdvanceResponse`, `QualityAssessmentResponse`, `CarePlanResponse`, `ObservationResponse`, `AcknowledgeTaskResponse`, `SummaryResponse`, `ResolveResponse`) — reference `SessionState`. CCC-2B defines its own response models.
- **`rules.py`** — all five functions are specific to the uncertain-signal-quality domain.
- **`content.py`** — `UNCERTAIN_SIGNAL_CARE_PLAN_EXCERPT` with identifier `DEMO-CP-PLACEMENT-001` is placement-guidance content.
- **`router.py`** — 9 endpoints, state machine logic, and `_build_summary()` are specific to this lifecycle.
- **Audit event names tied to this scenario** — `signal_advanced_to_uncertain`, `signal_quality_assessed`, `signal_advanced_to_stable_final`.

### Deferred abstraction

The following patterns are candidates for shared infrastructure only after CCC-2B and CCC-2C provide concrete evidence:

- **Router helpers** (`_require_session`, `_require_state`, `_append_audit`) — two implementations are not sufficient evidence. Extract after three scenarios confirm the pattern is stable.
- **`_PROHIBITED` safety-language test list** — currently local to `test_scenario_rules.py`. Move to `conftest.py` only after CCC-2B duplicates it.
- **Generic scenario engine or lifecycle runner** — not warranted until the lifecycle structure is known to be common across three scenarios.
- **Shared summary builder** — each scenario builds its own summary from its own domain content.

---

## Continuation notes for future sessions

- CCC-2B must not begin without Roland's explicit approval
- Shared abstractions from CCC-2A should be documented before CCC-2B scope is defined
- The `repository.py` module is the only persistence boundary; extending to a database belongs in CCC-4
- The `rules.py` module is intentionally pure; any LLM/AI explanation layer belongs in CCC-5
- No file in the `scenarios` package is currently shared between scenarios; premature abstraction should be resisted until CCC-2B's needs are concrete
