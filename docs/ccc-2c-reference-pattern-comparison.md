# CCC-2C — Reference Pattern Comparison

## Product thesis

CCC-2C proves that IO can compare a current synthetic pattern record with an earlier synthetic reference record, document that their pattern markers differ, preserve a caregiver-authored observation, and resolve the session — without interpreting the difference as clinical, urgent, dangerous, normal, abnormal, or action-requiring.

The system may conclude only:

> The current synthetic pattern marker is different from the synthetic reference pattern marker.

The system does not answer why the records differ, whether the difference is meaningful, whether either pattern is normal or abnormal, whether the infant is safe or unsafe, or whether any action is needed.

All data in this scenario is synthetic demonstration data only.

## Scenario identifier

`reference_pattern_comparison`

## Exact lifecycle

Four states, four audit events:

```
comparison_initiated
  -- POST /pattern-comparison -->
comparison_recorded
  -- POST /observations -->
observation_recorded
  -- POST /resolve -->
resolved
```

All other state-changing calls return HTTP 409. GET operations never change state and never append audit entries.

## Endpoint contract

| # | Method | Path | Success | Failure |
|---|---|---|---|---|
| 1 | POST | `/api/v1/comparison-sessions` | 201 | *(none)* |
| 2 | GET | `/api/v1/comparison-sessions/{session_id}` | 200 | 404 |
| 3 | POST | `/api/v1/comparison-sessions/{session_id}/pattern-comparison` | 200 | 404, 409 |
| 4 | GET | `/api/v1/comparison-sessions/{session_id}/care-plan` | 200 | 404, 409 |
| 5 | POST | `/api/v1/comparison-sessions/{session_id}/observations` | 201 | 404, 409, 422 |
| 6 | GET | `/api/v1/comparison-sessions/{session_id}/summary` | 200 | 404, 409 |
| 7 | POST | `/api/v1/comparison-sessions/{session_id}/resolve` | 200 | 404, 409 |

Endpoint 1 accepts no request body. Fixed synthetic events are generated internally at session creation. No client input is validated at session creation.

Care-plan GET is available from `comparison_recorded`, `observation_recorded`, and `resolved`.

Summary GET is available from `observation_recorded` and `resolved`.

## Models

### Enums

- `ComparisonSessionState`: `comparison_initiated`, `comparison_recorded`, `observation_recorded`, `resolved`
- `SyntheticPatternEventRole`: `reference`, `current`
- `SyntheticPatternEventType`: `pattern_snapshot`
- `PatternMarker`: `pattern_alpha`, `pattern_beta`
- `PatternConsistencyLabel`: `consistent`
- `PatternComparisonResult`: `different_from_reference`

### `PatternReading`

Fields: `marker: PatternMarker`, `description: str`

Descriptions are fixed, neutral, synthetic demonstration text containing no clinical, physiological, evaluative, or action language.

### `SyntheticPatternEvent`

Fields: `event_id`, `event_role`, `event_type`, `data_mode`, `pattern_marker`, `consistency_label`, `context_note`, `readings`, `generated_at`

Reference event: role `reference`, type `pattern_snapshot`, marker `pattern_alpha`, consistency `consistent`, three readings all with marker `pattern_alpha`.

Current event: role `current`, type `pattern_snapshot`, marker `pattern_beta`, consistency `consistent`, three readings all with marker `pattern_beta`.

The events always have different IDs. Markers carry no physiological or clinical meaning.

### `PatternComparisonAnnotation`

Fields: `annotation_id`, `reference_event_id`, `current_event_id`, `reference_pattern_marker`, `current_pattern_marker`, `comparison_result`, `explanation`, `data_mode`, `generated_at`

The annotation contains no observation prompt, recommendation, action field, severity, alert, warning, or clinical interpretation.

### `ComparisonScenarioSession`

Fields: `session_id`, `scenario_type`, `state`, `data_mode`, `reference_event`, `current_event`, `comparison_annotation` (optional), `observation` (optional), `created_at`, `updated_at`, `audit_history`

### `ComparisonSummary`

Fields: `summary_id`, `session_id`, `reference_pattern_record`, `current_pattern_record`, `comparison_annotation_record`, `caregiver_observation`, `care_plan_reference`, `record_review_points`, `record_note`, `data_mode`, `generated_at`

## Deterministic comparison rule

`compare_synthetic_patterns(reference_event, current_event) -> PatternComparisonAnnotation`

Validates fourteen conditions in order. Any failure raises `PatternComparisonError` immediately. The function is pure — no repository access, no logging side effect, no session mutation.

| # | Condition |
|---|---|
| 1 | Reference role is `reference` |
| 2 | Current role is `current` |
| 3 | Reference data mode is `synthetic_only` |
| 4 | Current data mode is `synthetic_only` |
| 5 | Reference event type is `pattern_snapshot` |
| 6 | Current event type is `pattern_snapshot` |
| 7 | Reference consistency label is `consistent` |
| 8 | Current consistency label is `consistent` |
| 9 | Reference readings are non-empty |
| 10 | Current readings are non-empty |
| 11 | All reference readings match the declared reference marker |
| 12 | All current readings match the declared current marker |
| 13 | Reference and current event IDs differ |
| 14 | Reference and current pattern markers differ |

Successful return: `PatternComparisonResult.different_from_reference`

## Defensive failure behavior

When `PatternComparisonError` is raised, the router returns HTTP 409 with:

> Pattern comparison could not be completed for this synthetic demonstration event.

On failure: state remains `comparison_initiated`, no annotation is stored, no audit entry is appended.

The normally API-created events always pass all fourteen conditions. Failure paths are defensive.

## Exact runtime wording (locked)

**Annotation explanation:**
> The current synthetic pattern marker is different from the synthetic reference pattern marker. This is synthetic demonstration data only.

**`reference_pattern_record`:**
> A synthetic reference record was documented with pattern marker pattern_alpha across all demonstration readings.

**`current_pattern_record`:**
> A synthetic current record was documented with pattern marker pattern_beta across all demonstration readings.

**`comparison_annotation_record`:**
> The deterministic rule found that the current synthetic pattern marker is different from the synthetic reference pattern marker.

**`record_review_points` (4):**
1. The synthetic reference record and current record are each preserved with their pattern markers.
2. The comparison result documents only that the two synthetic pattern markers differ.
3. The caregiver observation is preserved verbatim and attributed to the caregiver.
4. The synthetic care-plan reference is attached.

**`record_note`:**
> This summary organizes synthetic demonstration information for the caregiver's records.

## Exact care-plan content (locked)

Metadata: `excerpt_id: DEMO-CP-COMPARISON-001`, `version: 1.0`, `title: Pattern Comparison Record Format`, `source_label: SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED`, `relevant_to: reference_pattern_comparison`, `data_mode: synthetic_only`

Content (verbatim):

```
SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED

Section: Synthetic Pattern Comparison Record Format

This excerpt demonstrates one way to organize two synthetic pattern records side by side. It is development content and not a real discharge care plan.

For this demonstration, the record includes the synthetic marker assigned to each record, the time each record was generated, the comparison annotation, and the caregiver's observation in their own words.

The comparison annotation records only that the two synthetic markers differ. It does not explain why they differ or assign meaning to the difference.

This text is provided only for development and illustration.
```

## Audit events

| # | Event type | Actor | Source | From | To |
|---|---|---|---|---|---|
| 1 | `comparison_session_created` | `system` | `scenario_engine` | `None` | `comparison_initiated` |
| 2 | `pattern_comparison_recorded` | `system` | `deterministic_rule` | `comparison_initiated` | `comparison_recorded` |
| 3 | `observation_recorded` | `caregiver` | `caregiver_input` | `comparison_recorded` | `observation_recorded` |
| 4 | `comparison_session_resolved` | `caregiver` | `caregiver_action` | `observation_recorded` | `resolved` |

GET operations add no audit entries. Failed comparisons add no audit entries.

## Repository isolation

`comparison_repository.py` maintains an independent `_comparison_sessions` dict. It does not import from, read from, or write to the CCC-2A (`_sessions`) or CCC-2B (`_routine_sessions`) repositories.

Isolation is verified in eight directions by automated tests.

## Observation contract

Reuses `Observation` and `RecordObservationRequest` from shared models. Text is trimmed, preserved verbatim after trimming, attributed to `"caregiver"`, and stored with `data_mode: "synthetic_only"`. Empty, whitespace-only, or over-1000-character text returns 422.

## Known limitations

- In-memory storage only: sessions are lost on server restart.
- No authentication or authorization.
- No persistence.
- No database.
- No AI provider integration.
- No frontend.

These are not defects. They are deferred to later phases per the approved implementation plan.

## No abstraction completed

No shared repository, router protocol, or engine abstraction was introduced in CCC-2C. The three scenario implementations (CCC-2A, CCC-2B, CCC-2C) remain independent. A post-CCC-2C review will determine whether three examples justify extraction.

## Test inventory

- `test_comparison_rules.py`: 31 tests (rule logic and generator behavior)
- `test_comparison_endpoints.py`: 78 tests (lifecycle, isolation, safety, audit)
- Pre-existing tests (CCC-0 through CCC-2B): 136 (all pass unchanged)
- Complete suite: 245 passed

## Continuation notes

Next phase (CCC-2D) has not been defined. No CCC-2D scope has been approved. The next step requiring Roland's decision is: scope definition, approval, and implementation authorization for the next scenario.
