from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.scenarios.routine_models import (
    RoutineConsistencyAssessmentError,
    RoutineReadingLabel,
    RoutineSnapshotEvent,
    RoutineEventType,
    RoutineReading,
)
from app.scenarios.routine_repository import (
    clear_all_routine_sessions,
    get_routine_session,
    save_routine_session,
)
from app.scenarios.repository import clear_all_sessions

client = TestClient(app)

_PROHIBITED = [
    "contact",
    "healthcare team",
    "healthcare professional",
    "follow-up",
    "appointment",
    "expected range",
    "normal",
    "abnormal",
    "safe",
    "unsafe",
    "diagnos",
    "urgent",
    "emergency",
    "critical",
    "treatment",
    "prescribe",
    "medication",
]


@pytest.fixture(autouse=True)
def reset_all_sessions():
    clear_all_routine_sessions()
    clear_all_sessions()
    yield
    clear_all_routine_sessions()
    clear_all_sessions()


# ---------------------------------------------------------------------------
# Lifecycle helper
# ---------------------------------------------------------------------------

def _advance_routine_to(target: str) -> tuple[str, dict]:
    r = client.post("/api/v1/routine-sessions")
    assert r.status_code == 201, f"session creation failed: {r.text}"
    data = r.json()
    session_id = data["session_id"]

    if target == "check_initiated":
        return session_id, data

    r = client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment")
    assert r.status_code == 200, f"consistency assessment failed: {r.text}"
    data = r.json()

    if target == "consistency_assessed":
        return session_id, data

    r = client.post(
        f"/api/v1/routine-sessions/{session_id}/observations",
        json={"observation_text": "Routine check completed. Sensor was in place."},
    )
    assert r.status_code == 201, f"observation failed: {r.text}"
    data = r.json()

    if target == "observation_recorded":
        return session_id, data

    r = client.post(f"/api/v1/routine-sessions/{session_id}/resolve")
    assert r.status_code == 200, f"resolve failed: {r.text}"
    data = r.json()

    if target == "resolved":
        return session_id, data

    raise ValueError(f"Unknown target state: {target}")


# ---------------------------------------------------------------------------
# Session creation
# ---------------------------------------------------------------------------

def test_create_routine_session_returns_201():
    r = client.post("/api/v1/routine-sessions")
    assert r.status_code == 201


def test_create_routine_session_initial_state_is_check_initiated():
    r = client.post("/api/v1/routine-sessions")
    assert r.json()["state"] == "check_initiated"


def test_create_routine_session_response_has_synthetic_data_mode():
    r = client.post("/api/v1/routine-sessions")
    assert r.json()["data_mode"] == "synthetic_only"


def test_create_routine_session_has_expected_scenario_type_and_snapshot():
    r = client.post("/api/v1/routine-sessions")
    data = r.json()
    assert data["scenario_type"] == "routine_signal_documentation"
    assert data["current_event"]["event_type"] == "routine_snapshot"


def test_create_routine_session_has_no_alert_task_or_acknowledgment_fields():
    r = client.post("/api/v1/routine-sessions")
    data = r.json()
    assert "task" not in data or data.get("task") is None
    assert "alert" not in data
    assert "acknowledgment" not in data
    assert data.get("consistency_assessment") is None
    assert data.get("observation") is None


# ---------------------------------------------------------------------------
# Session identity
# ---------------------------------------------------------------------------

def test_get_routine_session_returns_200():
    session_id, _ = _advance_routine_to("check_initiated")
    r = client.get(f"/api/v1/routine-sessions/{session_id}")
    assert r.status_code == 200


def test_get_unknown_routine_session_returns_404():
    r = client.get("/api/v1/routine-sessions/00000000-0000-0000-0000-000000000000")
    assert r.status_code == 404


# ---------------------------------------------------------------------------
# Repository isolation (cross-route)
# ---------------------------------------------------------------------------

def test_cross_route_session_ids_are_isolated_both_directions():
    from app.scenarios.repository import create_session, get_session
    from app.scenarios.models import (
        ScenarioSession, SessionState, SyntheticSignalEvent, SignalEventType,
        SignalQualityLabel, Reading,
    )
    from datetime import UTC, datetime
    from uuid import uuid4

    routine_r = client.post("/api/v1/routine-sessions")
    routine_id = routine_r.json()["session_id"]

    # Routine ID not found through CCC-2A route
    r = client.get(f"/api/v1/scenario-sessions/{routine_id}")
    assert r.status_code == 404

    # CCC-2A ID not found through routine route
    ccc2a_id = str(uuid4())
    now = datetime.now(UTC)
    event = SyntheticSignalEvent(
        event_id=str(uuid4()),
        event_type=SignalEventType.initial_stable,
        sensor_id="DEMO-SENSOR-A1",
        data_mode="synthetic_only",
        event_label="consistent_readings",
        context_note="test",
        readings=[Reading(label=SignalQualityLabel.stable, description="baseline")],
        generated_at=now,
    )
    from app.scenarios.models import AuditActor, AuditEntry
    session = ScenarioSession(
        session_id=ccc2a_id,
        scenario_type="uncertain_signal",
        state=SessionState.initial_stable_presented,
        data_mode="synthetic_only",
        current_signal_event=event,
        created_at=now,
        updated_at=now,
    )
    create_session(session)

    r = client.get(f"/api/v1/routine-sessions/{ccc2a_id}")
    assert r.status_code == 404


def test_clearing_routine_repository_does_not_clear_ccc2a_repository():
    from app.scenarios.repository import get_session

    ccc2a_r = client.post("/api/v1/scenario-sessions")
    ccc2a_id = ccc2a_r.json()["session_id"]

    clear_all_routine_sessions()

    assert get_session(ccc2a_id) is not None


def test_clearing_ccc2a_repository_does_not_clear_routine_repository():
    routine_r = client.post("/api/v1/routine-sessions")
    routine_id = routine_r.json()["session_id"]

    clear_all_sessions()

    assert get_routine_session(routine_id) is not None


# ---------------------------------------------------------------------------
# Consistency assessment
# ---------------------------------------------------------------------------

def test_consistency_assessment_from_check_initiated_returns_200():
    session_id, _ = _advance_routine_to("check_initiated")
    r = client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment")
    assert r.status_code == 200


def test_consistency_assessment_state_becomes_consistency_assessed():
    session_id, _ = _advance_routine_to("check_initiated")
    r = client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment")
    assert r.json()["state"] == "consistency_assessed"


def test_consistency_assessment_response_has_synthetic_data_mode():
    session_id, _ = _advance_routine_to("check_initiated")
    r = client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment")
    assert r.json()["data_mode"] == "synthetic_only"


def test_consistency_assessment_text_is_pattern_only():
    session_id, _ = _advance_routine_to("check_initiated")
    r = client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment")
    assessment = r.json()["consistency_assessment"]
    combined = (assessment["reason"] + " " + assessment["observation_prompt"]).lower()
    for term in _PROHIBITED:
        assert term not in combined, f"Prohibited term '{term}' in assessment text"


def test_duplicate_consistency_assessment_returns_409():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment")
    assert r.status_code == 409


def test_consistency_assessment_from_wrong_state_returns_409():
    session_id, _ = _advance_routine_to("observation_recorded")
    r = client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment")
    assert r.status_code == 409


def test_consistency_assessment_defensive_failure_returns_409():
    session_id, _ = _advance_routine_to("check_initiated")
    with patch(
        "app.scenarios.routine_router.assess_routine_consistency",
        side_effect=RoutineConsistencyAssessmentError("injected failure"),
    ):
        r = client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment")
    assert r.status_code == 409
    assert "could not be completed" in r.json()["detail"]


def test_consistency_assessment_defensive_failure_state_and_audit_unchanged():
    session_id, _ = _advance_routine_to("check_initiated")
    audit_before = client.get(f"/api/v1/routine-sessions/{session_id}").json()["audit_history"]

    with patch(
        "app.scenarios.routine_router.assess_routine_consistency",
        side_effect=RoutineConsistencyAssessmentError("injected failure"),
    ):
        client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment")

    session_after = client.get(f"/api/v1/routine-sessions/{session_id}").json()
    assert session_after["state"] == "check_initiated"
    assert session_after["consistency_assessment"] is None
    assert len(session_after["audit_history"]) == len(audit_before)


# ---------------------------------------------------------------------------
# Care plan (idempotent GET)
# ---------------------------------------------------------------------------

def test_get_routine_care_plan_from_consistency_assessed_returns_200():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/care-plan")
    assert r.status_code == 200


def test_get_routine_care_plan_excerpt_id_is_demo_cp_routine_001():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/care-plan")
    assert r.json()["care_plan_excerpt"]["excerpt_id"] == "DEMO-CP-ROUTINE-001"


def test_get_routine_care_plan_relevant_to_matches_scenario_type():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/care-plan")
    assert r.json()["care_plan_excerpt"]["relevant_to"] == "routine_signal_documentation"


def test_get_routine_care_plan_source_label_identifies_synthetic_origin():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/care-plan")
    label = r.json()["care_plan_excerpt"]["source_label"]
    assert "NOT CLINICIAN-AUTHORED" in label


def test_get_routine_care_plan_called_twice_returns_same_excerpt_id_and_version():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r1 = client.get(f"/api/v1/routine-sessions/{session_id}/care-plan").json()
    r2 = client.get(f"/api/v1/routine-sessions/{session_id}/care-plan").json()
    assert r1["care_plan_excerpt"]["excerpt_id"] == r2["care_plan_excerpt"]["excerpt_id"]
    assert r1["care_plan_excerpt"]["version"] == r2["care_plan_excerpt"]["version"]


def test_get_routine_care_plan_does_not_advance_state():
    session_id, _ = _advance_routine_to("consistency_assessed")
    client.get(f"/api/v1/routine-sessions/{session_id}/care-plan")
    r = client.get(f"/api/v1/routine-sessions/{session_id}")
    assert r.json()["state"] == "consistency_assessed"


def test_repeated_care_plan_get_preserves_audit_length():
    session_id, _ = _advance_routine_to("consistency_assessed")
    audit_len = len(client.get(f"/api/v1/routine-sessions/{session_id}").json()["audit_history"])
    client.get(f"/api/v1/routine-sessions/{session_id}/care-plan")
    client.get(f"/api/v1/routine-sessions/{session_id}/care-plan")
    after = client.get(f"/api/v1/routine-sessions/{session_id}").json()
    assert len(after["audit_history"]) == audit_len


def test_get_routine_care_plan_content_contains_no_prohibited_language():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/care-plan")
    content = r.json()["care_plan_excerpt"]["content"].lower()
    for term in _PROHIBITED:
        assert term not in content, f"Prohibited term '{term}' in care-plan content"


def test_get_routine_care_plan_unavailable_before_consistency_assessed():
    session_id, _ = _advance_routine_to("check_initiated")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/care-plan")
    assert r.status_code == 409


# ---------------------------------------------------------------------------
# Observations
# ---------------------------------------------------------------------------

def test_record_routine_observation_from_consistency_assessed_returns_201():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.post(
        f"/api/v1/routine-sessions/{session_id}/observations",
        json={"observation_text": "Sensor was in place. No changes noted."},
    )
    assert r.status_code == 201


def test_record_routine_observation_state_becomes_observation_recorded():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.post(
        f"/api/v1/routine-sessions/{session_id}/observations",
        json={"observation_text": "Sensor was in place."},
    )
    assert r.json()["state"] == "observation_recorded"


def test_routine_observation_attributed_to_caregiver():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.post(
        f"/api/v1/routine-sessions/{session_id}/observations",
        json={"observation_text": "Sensor was in place."},
    )
    assert r.json()["observation"]["attributed_to"] == "caregiver"


def test_routine_observation_text_trimmed_and_preserved_verbatim():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.post(
        f"/api/v1/routine-sessions/{session_id}/observations",
        json={"observation_text": "  Sensor looked fine.  "},
    )
    assert r.json()["observation"]["observation_text"] == "Sensor looked fine."


def test_routine_empty_observation_returns_422():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.post(
        f"/api/v1/routine-sessions/{session_id}/observations",
        json={"observation_text": ""},
    )
    assert r.status_code == 422


def test_routine_whitespace_only_observation_returns_422():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.post(
        f"/api/v1/routine-sessions/{session_id}/observations",
        json={"observation_text": "   "},
    )
    assert r.status_code == 422


def test_routine_observation_exceeding_1000_characters_returns_422():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.post(
        f"/api/v1/routine-sessions/{session_id}/observations",
        json={"observation_text": "x" * 1001},
    )
    assert r.status_code == 422


def test_record_routine_observation_from_wrong_state_returns_409():
    session_id, _ = _advance_routine_to("check_initiated")
    r = client.post(
        f"/api/v1/routine-sessions/{session_id}/observations",
        json={"observation_text": "Sensor was in place."},
    )
    assert r.status_code == 409


# ---------------------------------------------------------------------------
# Summary (idempotent GET)
# ---------------------------------------------------------------------------

def test_get_routine_summary_from_observation_recorded_returns_200():
    session_id, _ = _advance_routine_to("observation_recorded")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    assert r.status_code == 200


def test_get_routine_summary_from_resolved_returns_200():
    session_id, _ = _advance_routine_to("resolved")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    assert r.status_code == 200


def test_get_routine_summary_routine_signal_record_exact_wording():
    session_id, _ = _advance_routine_to("observation_recorded")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    expected = (
        "A synthetic routine snapshot was recorded with a consistent pattern "
        "across the demonstration readings."
    )
    assert r.json()["summary"]["routine_signal_record"] == expected


def test_get_routine_summary_consistency_assessment_exact_wording():
    session_id, _ = _advance_routine_to("observation_recorded")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    expected = (
        "The deterministic rule found that every provided synthetic reading "
        "used the approved consistent-pattern label."
    )
    assert r.json()["summary"]["consistency_assessment"] == expected


def test_get_routine_summary_caregiver_observation_attributed_to_caregiver():
    session_id, _ = _advance_routine_to("observation_recorded")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    obs = r.json()["summary"]["caregiver_observation"]
    assert obs["attributed_to"] == "caregiver"
    assert obs["text"]


def test_get_routine_summary_observation_text_is_verbatim_and_unmodified():
    session_id, _ = _advance_routine_to("consistency_assessed")
    submitted = "Checked sensor. Appeared as placed."
    client.post(
        f"/api/v1/routine-sessions/{session_id}/observations",
        json={"observation_text": submitted},
    )
    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    assert r.json()["summary"]["caregiver_observation"]["text"] == submitted


def test_get_routine_summary_care_plan_reference_matches_excerpt_id():
    session_id, _ = _advance_routine_to("observation_recorded")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    ref = r.json()["summary"]["care_plan_reference"]
    assert ref["excerpt_id"] == "DEMO-CP-ROUTINE-001"


def test_get_routine_summary_review_points_match_approved_contract():
    session_id, _ = _advance_routine_to("observation_recorded")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    points = r.json()["summary"]["record_review_points"]
    assert len(points) == 4
    assert points[0] == "Approximate time and duration are available in the routine record."
    assert points[1] == "Synthetic monitoring context is attached."
    assert points[2] == "The caregiver observation is preserved verbatim and attributed to the caregiver."
    assert points[3] == "The synthetic care-plan reference is attached."


def test_get_routine_summary_record_note_matches_approved_contract():
    session_id, _ = _advance_routine_to("observation_recorded")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    expected = "This summary organizes synthetic demonstration information for the caregiver's records."
    assert r.json()["summary"]["record_note"] == expected


def test_get_routine_summary_called_twice_returns_consistent_fields():
    session_id, _ = _advance_routine_to("observation_recorded")
    r1 = client.get(f"/api/v1/routine-sessions/{session_id}/summary").json()
    r2 = client.get(f"/api/v1/routine-sessions/{session_id}/summary").json()
    assert r1["summary"]["routine_signal_record"] == r2["summary"]["routine_signal_record"]
    assert r1["summary"]["consistency_assessment"] == r2["summary"]["consistency_assessment"]
    assert r1["summary"]["record_note"] == r2["summary"]["record_note"]
    assert r1["summary"]["caregiver_observation"] == r2["summary"]["caregiver_observation"]
    assert r1["summary"]["care_plan_reference"] == r2["summary"]["care_plan_reference"]


def test_get_routine_summary_does_not_advance_state():
    session_id, _ = _advance_routine_to("observation_recorded")
    client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    r = client.get(f"/api/v1/routine-sessions/{session_id}")
    assert r.json()["state"] == "observation_recorded"


def test_repeated_summary_get_preserves_audit_length():
    session_id, _ = _advance_routine_to("observation_recorded")
    audit_len = len(client.get(f"/api/v1/routine-sessions/{session_id}").json()["audit_history"])
    client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    after = client.get(f"/api/v1/routine-sessions/{session_id}").json()
    assert len(after["audit_history"]) == audit_len


def test_get_routine_summary_content_contains_no_prohibited_language():
    session_id, _ = _advance_routine_to("observation_recorded")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    summary = r.json()["summary"]
    combined = (
        summary["routine_signal_record"]
        + " "
        + summary["consistency_assessment"]
        + " "
        + " ".join(summary["record_review_points"])
        + " "
        + summary["record_note"]
    ).lower()
    for term in _PROHIBITED:
        assert term not in combined, f"Prohibited term '{term}' in summary content"


def test_get_routine_summary_unavailable_before_observation_recorded():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    assert r.status_code == 409


# ---------------------------------------------------------------------------
# Resolution
# ---------------------------------------------------------------------------

def test_resolve_routine_session_requires_observation_recorded_state():
    session_id, _ = _advance_routine_to("consistency_assessed")
    r = client.post(f"/api/v1/routine-sessions/{session_id}/resolve")
    assert r.status_code == 409


def test_resolve_routine_session_from_observation_recorded_returns_200():
    session_id, _ = _advance_routine_to("observation_recorded")
    r = client.post(f"/api/v1/routine-sessions/{session_id}/resolve")
    assert r.status_code == 200


def test_resolve_routine_session_state_becomes_resolved():
    session_id, _ = _advance_routine_to("observation_recorded")
    r = client.post(f"/api/v1/routine-sessions/{session_id}/resolve")
    assert r.json()["state"] == "resolved"


def test_duplicate_resolve_returns_409():
    session_id, _ = _advance_routine_to("resolved")
    r = client.post(f"/api/v1/routine-sessions/{session_id}/resolve")
    assert r.status_code == 409


def test_post_resolve_all_state_changing_endpoints_rejected():
    session_id, _ = _advance_routine_to("resolved")
    assert (
        client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment").status_code
        == 409
    )
    assert (
        client.post(
            f"/api/v1/routine-sessions/{session_id}/observations",
            json={"observation_text": "late note"},
        ).status_code
        == 409
    )


# ---------------------------------------------------------------------------
# Audit history
# ---------------------------------------------------------------------------

def test_routine_audit_has_four_entries_after_full_lifecycle():
    session_id, _ = _advance_routine_to("resolved")
    audit = client.get(f"/api/v1/routine-sessions/{session_id}").json()["audit_history"]
    assert len(audit) == 4


def test_routine_audit_event_types_are_in_correct_order():
    session_id, _ = _advance_routine_to("resolved")
    audit = client.get(f"/api/v1/routine-sessions/{session_id}").json()["audit_history"]
    expected = [
        "routine_session_created",
        "signal_consistency_assessed",
        "observation_recorded",
        "routine_session_resolved",
    ]
    assert [e["event_type"] for e in audit] == expected


def test_routine_audit_actors_and_sources_match_contract():
    session_id, _ = _advance_routine_to("resolved")
    audit = client.get(f"/api/v1/routine-sessions/{session_id}").json()["audit_history"]
    assert audit[0]["actor"] == "system"
    assert audit[0]["source_description"] == "scenario_engine"
    assert audit[1]["actor"] == "system"
    assert audit[1]["source_description"] == "deterministic_rule"
    assert audit[2]["actor"] == "caregiver"
    assert audit[2]["source_description"] == "caregiver_input"
    assert audit[3]["actor"] == "caregiver"
    assert audit[3]["source_description"] == "caregiver_action"


def test_routine_audit_state_strings_match_all_four_transitions():
    session_id, _ = _advance_routine_to("resolved")
    audit = client.get(f"/api/v1/routine-sessions/{session_id}").json()["audit_history"]
    expected_transitions = [
        (None, "check_initiated"),
        ("check_initiated", "consistency_assessed"),
        ("consistency_assessed", "observation_recorded"),
        ("observation_recorded", "resolved"),
    ]
    for entry, (expected_from, expected_to) in zip(audit, expected_transitions):
        assert entry["from_state"] == expected_from
        assert entry["to_state"] == expected_to


def test_routine_session_with_audit_history_has_synthetic_data_mode():
    session_id, _ = _advance_routine_to("resolved")
    session = client.get(f"/api/v1/routine-sessions/{session_id}").json()
    assert session["data_mode"] == "synthetic_only"
    assert len(session["audit_history"]) == 4


def test_routine_audit_entries_are_append_only():
    session_id, _ = _advance_routine_to("check_initiated")
    r = client.get(f"/api/v1/routine-sessions/{session_id}")
    first_entry = r.json()["audit_history"][0]
    assert first_entry["event_type"] == "routine_session_created"

    client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment")
    r = client.get(f"/api/v1/routine-sessions/{session_id}")
    audit = r.json()["audit_history"]
    assert len(audit) == 2
    assert audit[0] == first_entry


def test_get_operations_do_not_add_audit_entries():
    session_id, _ = _advance_routine_to("observation_recorded")
    audit_len = len(client.get(f"/api/v1/routine-sessions/{session_id}").json()["audit_history"])

    client.get(f"/api/v1/routine-sessions/{session_id}/care-plan")
    client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    client.get(f"/api/v1/routine-sessions/{session_id}")

    after = client.get(f"/api/v1/routine-sessions/{session_id}").json()
    assert len(after["audit_history"]) == audit_len


# ---------------------------------------------------------------------------
# Cross-cutting: domain data mode
# ---------------------------------------------------------------------------

def test_all_routine_domain_responses_use_synthetic_data_mode():
    session_id, _ = _advance_routine_to("check_initiated")

    r = client.post("/api/v1/routine-sessions")
    assert r.json()["data_mode"] == "synthetic_only"

    r = client.post(f"/api/v1/routine-sessions/{session_id}/consistency-assessment")
    assert r.json()["data_mode"] == "synthetic_only"

    r = client.get(f"/api/v1/routine-sessions/{session_id}/care-plan")
    assert r.json()["data_mode"] == "synthetic_only"
    assert r.json()["care_plan_excerpt"]["data_mode"] == "synthetic_only"

    r = client.post(
        f"/api/v1/routine-sessions/{session_id}/observations",
        json={"observation_text": "All looked fine."},
    )
    assert r.json()["data_mode"] == "synthetic_only"
    assert r.json()["observation"]["data_mode"] == "synthetic_only"

    r = client.get(f"/api/v1/routine-sessions/{session_id}/summary")
    assert r.json()["data_mode"] == "synthetic_only"
    assert r.json()["summary"]["data_mode"] == "synthetic_only"

    r = client.post(f"/api/v1/routine-sessions/{session_id}/resolve")
    assert r.json()["data_mode"] == "synthetic_only"
