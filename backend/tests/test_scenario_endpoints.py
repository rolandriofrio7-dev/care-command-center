import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.scenarios.repository import clear_all_sessions

client = TestClient(app)


@pytest.fixture(autouse=True)
def reset_sessions():
    clear_all_sessions()
    yield
    clear_all_sessions()


# ---------------------------------------------------------------------------
# Lifecycle helper
# ---------------------------------------------------------------------------

def _advance_to(target: str) -> tuple[str, dict]:
    """Advance a new session to the target state. Returns (session_id, last response data)."""
    r = client.post("/api/v1/scenario-sessions")
    assert r.status_code == 201, f"session creation failed: {r.text}"
    data = r.json()
    session_id = data["session_id"]

    if target == "initial_stable_presented":
        return session_id, data

    r = client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    assert r.status_code == 200, f"first advance failed: {r.text}"
    data = r.json()
    task_id = data["task"]["task_id"]

    if target == "uncertain_presented":
        return session_id, data

    r = client.post(f"/api/v1/scenario-sessions/{session_id}/quality-assessment")
    assert r.status_code == 200, f"quality assessment failed: {r.text}"
    data = r.json()

    if target == "quality_assessed":
        return session_id, data

    r = client.post(
        f"/api/v1/scenario-sessions/{session_id}/observations",
        json={"observation_text": "Checked sensor placement. Sensor had shifted."},
    )
    assert r.status_code == 201, f"observation failed: {r.text}"
    data = r.json()

    if target == "observation_recorded":
        return session_id, data

    r = client.post(
        f"/api/v1/scenario-sessions/{session_id}/tasks/{task_id}/acknowledge"
    )
    assert r.status_code == 200, f"acknowledge failed: {r.text}"
    data = r.json()

    if target == "task_acknowledged":
        return session_id, data

    r = client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    assert r.status_code == 200, f"second advance failed: {r.text}"
    data = r.json()

    if target == "later_stable_presented":
        return session_id, data

    r = client.post(f"/api/v1/scenario-sessions/{session_id}/resolve")
    assert r.status_code == 200, f"resolve failed: {r.text}"
    data = r.json()

    if target == "resolved":
        return session_id, data

    raise ValueError(f"Unknown target state: {target}")


# ---------------------------------------------------------------------------
# Session creation
# ---------------------------------------------------------------------------

def test_create_session_returns_201():
    r = client.post("/api/v1/scenario-sessions")
    assert r.status_code == 201


def test_create_session_initial_state_is_initial_stable_presented():
    r = client.post("/api/v1/scenario-sessions")
    assert r.json()["state"] == "initial_stable_presented"


def test_create_session_response_has_synthetic_data_mode():
    r = client.post("/api/v1/scenario-sessions")
    assert r.json()["data_mode"] == "synthetic_only"


def test_create_session_includes_initial_stable_signal_event():
    r = client.post("/api/v1/scenario-sessions")
    event = r.json()["current_signal_event"]
    assert event["event_type"] == "initial_stable"


# ---------------------------------------------------------------------------
# Session retrieval
# ---------------------------------------------------------------------------

def test_get_session_returns_200():
    session_id, _ = _advance_to("initial_stable_presented")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}")
    assert r.status_code == 200


def test_get_unknown_session_returns_404():
    r = client.get("/api/v1/scenario-sessions/00000000-0000-0000-0000-000000000000")
    assert r.status_code == 404


# ---------------------------------------------------------------------------
# First advance: initial_stable_presented → uncertain_presented
# ---------------------------------------------------------------------------

def test_first_advance_from_initial_stable_returns_200():
    session_id, _ = _advance_to("initial_stable_presented")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    assert r.status_code == 200


def test_first_advance_produces_uncertain_event_type():
    session_id, _ = _advance_to("initial_stable_presented")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    assert r.json()["current_signal_event"]["event_type"] == "uncertain"


def test_first_advance_state_becomes_uncertain_presented():
    session_id, _ = _advance_to("initial_stable_presented")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    assert r.json()["state"] == "uncertain_presented"


def test_first_advance_generates_pending_task():
    session_id, _ = _advance_to("initial_stable_presented")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    task = r.json()["task"]
    assert task["status"] == "pending"
    assert task["prompt"]


# ---------------------------------------------------------------------------
# Quality assessment
# ---------------------------------------------------------------------------

def test_quality_assessment_from_uncertain_presented_returns_200():
    session_id, _ = _advance_to("uncertain_presented")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/quality-assessment")
    assert r.status_code == 200


def test_quality_assessment_quality_is_uncertain():
    session_id, _ = _advance_to("uncertain_presented")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/quality-assessment")
    assert r.json()["quality_assessment"]["quality"] == "uncertain"


def test_quality_assessment_state_becomes_quality_assessed():
    session_id, _ = _advance_to("uncertain_presented")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/quality-assessment")
    assert r.json()["state"] == "quality_assessed"


def test_quality_assessment_from_wrong_state_returns_409():
    session_id, _ = _advance_to("initial_stable_presented")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/quality-assessment")
    assert r.status_code == 409


# ---------------------------------------------------------------------------
# Care-plan retrieval (idempotent)
# ---------------------------------------------------------------------------

def test_get_care_plan_from_quality_assessed_returns_200():
    session_id, _ = _advance_to("quality_assessed")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}/care-plan")
    assert r.status_code == 200


def test_get_care_plan_does_not_advance_state():
    session_id, _ = _advance_to("quality_assessed")
    client.get(f"/api/v1/scenario-sessions/{session_id}/care-plan")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}")
    assert r.json()["state"] == "quality_assessed"


def test_get_care_plan_source_label_identifies_synthetic_origin():
    session_id, _ = _advance_to("quality_assessed")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}/care-plan")
    label = r.json()["care_plan_excerpt"]["source_label"]
    assert "NOT CLINICIAN-AUTHORED" in label


def test_get_care_plan_called_twice_returns_same_excerpt_id_and_version():
    session_id, _ = _advance_to("quality_assessed")
    r1 = client.get(f"/api/v1/scenario-sessions/{session_id}/care-plan").json()
    r2 = client.get(f"/api/v1/scenario-sessions/{session_id}/care-plan").json()
    assert r1["care_plan_excerpt"]["excerpt_id"] == r2["care_plan_excerpt"]["excerpt_id"]
    assert r1["care_plan_excerpt"]["version"] == r2["care_plan_excerpt"]["version"]


# ---------------------------------------------------------------------------
# Observation recording
# ---------------------------------------------------------------------------

def test_record_observation_from_quality_assessed_returns_201():
    session_id, _ = _advance_to("quality_assessed")
    r = client.post(
        f"/api/v1/scenario-sessions/{session_id}/observations",
        json={"observation_text": "Sensor had shifted from original position."},
    )
    assert r.status_code == 201


def test_record_observation_state_becomes_observation_recorded():
    session_id, _ = _advance_to("quality_assessed")
    r = client.post(
        f"/api/v1/scenario-sessions/{session_id}/observations",
        json={"observation_text": "Sensor had shifted from original position."},
    )
    assert r.json()["state"] == "observation_recorded"


def test_whitespace_only_observation_returns_422():
    session_id, _ = _advance_to("quality_assessed")
    r = client.post(
        f"/api/v1/scenario-sessions/{session_id}/observations",
        json={"observation_text": "   "},
    )
    assert r.status_code == 422


def test_observation_text_preserved_after_trim():
    session_id, _ = _advance_to("quality_assessed")
    r = client.post(
        f"/api/v1/scenario-sessions/{session_id}/observations",
        json={"observation_text": "  Sensor had shifted.  "},
    )
    stored = r.json()["observation"]["observation_text"]
    assert stored == "Sensor had shifted."


def test_observation_too_long_returns_422():
    session_id, _ = _advance_to("quality_assessed")
    r = client.post(
        f"/api/v1/scenario-sessions/{session_id}/observations",
        json={"observation_text": "x" * 1001},
    )
    assert r.status_code == 422


def test_record_observation_from_wrong_state_returns_409():
    session_id, _ = _advance_to("initial_stable_presented")
    r = client.post(
        f"/api/v1/scenario-sessions/{session_id}/observations",
        json={"observation_text": "Some observation."},
    )
    assert r.status_code == 409


# ---------------------------------------------------------------------------
# Task acknowledgment
# ---------------------------------------------------------------------------

def test_acknowledge_task_from_observation_recorded_returns_200():
    session_id, _ = _advance_to("observation_recorded")
    task_id = client.get(f"/api/v1/scenario-sessions/{session_id}").json()["task"]["task_id"]
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/tasks/{task_id}/acknowledge")
    assert r.status_code == 200


def test_acknowledge_task_state_becomes_task_acknowledged():
    session_id, _ = _advance_to("observation_recorded")
    task_id = client.get(f"/api/v1/scenario-sessions/{session_id}").json()["task"]["task_id"]
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/tasks/{task_id}/acknowledge")
    assert r.json()["state"] == "task_acknowledged"


def test_duplicate_acknowledge_returns_409():
    session_id, _ = _advance_to("observation_recorded")
    task_id = client.get(f"/api/v1/scenario-sessions/{session_id}").json()["task"]["task_id"]
    client.post(f"/api/v1/scenario-sessions/{session_id}/tasks/{task_id}/acknowledge")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/tasks/{task_id}/acknowledge")
    assert r.status_code == 409


def test_acknowledge_unknown_task_id_returns_404():
    session_id, _ = _advance_to("observation_recorded")
    r = client.post(
        f"/api/v1/scenario-sessions/{session_id}/tasks/00000000-0000-0000-0000-000000000000/acknowledge"
    )
    assert r.status_code == 404


# ---------------------------------------------------------------------------
# Second advance: task_acknowledged → later_stable_presented
# ---------------------------------------------------------------------------

def test_second_advance_from_task_acknowledged_returns_200():
    session_id, _ = _advance_to("task_acknowledged")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    assert r.status_code == 200


def test_second_advance_produces_later_stable_event_type():
    session_id, _ = _advance_to("task_acknowledged")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    assert r.json()["current_signal_event"]["event_type"] == "later_stable"


def test_second_advance_state_becomes_later_stable_presented():
    session_id, _ = _advance_to("task_acknowledged")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    assert r.json()["state"] == "later_stable_presented"


# ---------------------------------------------------------------------------
# Summary retrieval (idempotent)
# ---------------------------------------------------------------------------

def test_get_summary_from_later_stable_presented_returns_200():
    session_id, _ = _advance_to("later_stable_presented")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}/summary")
    assert r.status_code == 200


def test_get_summary_does_not_advance_state():
    session_id, _ = _advance_to("later_stable_presented")
    audit_len_before = len(
        client.get(f"/api/v1/scenario-sessions/{session_id}").json()["audit_history"]
    )
    client.get(f"/api/v1/scenario-sessions/{session_id}/summary")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}")
    assert r.json()["state"] == "later_stable_presented"
    assert len(r.json()["audit_history"]) == audit_len_before


def test_get_summary_caregiver_observation_is_attributed():
    session_id, _ = _advance_to("later_stable_presented")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}/summary")
    obs = r.json()["summary"]["caregiver_observation"]
    assert obs["attributed_to"] == "caregiver"
    assert obs["text"]


def test_get_summary_includes_care_plan_reference():
    session_id, _ = _advance_to("later_stable_presented")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}/summary")
    ref = r.json()["summary"]["care_plan_reference"]
    assert ref["excerpt_id"] == "DEMO-CP-PLACEMENT-001"


# ---------------------------------------------------------------------------
# Resolution
# ---------------------------------------------------------------------------

def test_resolve_blocked_before_later_stable_state():
    session_id, _ = _advance_to("task_acknowledged")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/resolve")
    assert r.status_code == 409


def test_resolve_from_later_stable_presented_returns_200():
    session_id, _ = _advance_to("later_stable_presented")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/resolve")
    assert r.status_code == 200


def test_resolve_state_becomes_resolved():
    session_id, _ = _advance_to("later_stable_presented")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/resolve")
    assert r.json()["state"] == "resolved"


def test_resolve_from_wrong_state_returns_409():
    session_id, _ = _advance_to("observation_recorded")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/resolve")
    assert r.status_code == 409


# ---------------------------------------------------------------------------
# Audit history
# ---------------------------------------------------------------------------

def test_audit_history_entries_append_only_and_ordered():
    session_id, _ = _advance_to("initial_stable_presented")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}")
    audit_after_create = r.json()["audit_history"]
    assert len(audit_after_create) == 1

    client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}")
    audit_after_advance = r.json()["audit_history"]
    assert len(audit_after_advance) == 2

    # First entry is preserved unchanged
    assert audit_after_advance[0] == audit_after_create[0]

    # Entries are in chronological order
    from datetime import timezone
    t1 = audit_after_advance[0]["occurred_at"]
    t2 = audit_after_advance[1]["occurred_at"]
    assert t1 <= t2


def test_audit_history_records_every_state_transition():
    session_id, _ = _advance_to("resolved")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}")
    audit = r.json()["audit_history"]
    assert len(audit) == 7
    expected_types = [
        "session_created",
        "signal_advanced_to_uncertain",
        "signal_quality_assessed",
        "observation_recorded",
        "task_acknowledged",
        "signal_advanced_to_stable_final",
        "session_resolved",
    ]
    assert [e["event_type"] for e in audit] == expected_types


def test_audit_entry_actor_matches_operation():
    session_id, _ = _advance_to("resolved")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}")
    audit = r.json()["audit_history"]

    assert audit[0]["event_type"] == "session_created"
    assert audit[0]["actor"] == "system"

    assert audit[2]["event_type"] == "signal_quality_assessed"
    assert audit[2]["actor"] == "system"

    assert audit[1]["actor"] == "caregiver"
    assert audit[3]["actor"] == "caregiver"
    assert audit[4]["actor"] == "caregiver"
    assert audit[5]["actor"] == "caregiver"
    assert audit[6]["actor"] == "caregiver"


def test_audit_length_unchanged_after_get_operations():
    session_id, _ = _advance_to("quality_assessed")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}")
    audit_len = len(r.json()["audit_history"])

    client.get(f"/api/v1/scenario-sessions/{session_id}/care-plan")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}")
    assert len(r.json()["audit_history"]) == audit_len

    client.get(f"/api/v1/scenario-sessions/{session_id}/care-plan")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}")
    assert len(r.json()["audit_history"]) == audit_len


# ---------------------------------------------------------------------------
# Cross-cutting: invalid advance
# ---------------------------------------------------------------------------

def test_advance_from_uncertain_presented_returns_409():
    session_id, _ = _advance_to("uncertain_presented")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    assert r.status_code == 409


# ---------------------------------------------------------------------------
# Cross-cutting: unknown session
# ---------------------------------------------------------------------------

def test_unknown_session_returns_404_on_state_changing_endpoints():
    bad_id = "00000000-0000-0000-0000-000000000000"
    assert client.post(f"/api/v1/scenario-sessions/{bad_id}/advance").status_code == 404
    assert (
        client.post(f"/api/v1/scenario-sessions/{bad_id}/quality-assessment").status_code
        == 404
    )
    assert (
        client.post(
            f"/api/v1/scenario-sessions/{bad_id}/observations",
            json={"observation_text": "test"},
        ).status_code
        == 404
    )
    assert client.post(f"/api/v1/scenario-sessions/{bad_id}/resolve").status_code == 404


# ---------------------------------------------------------------------------
# Cross-cutting: resolved session
# ---------------------------------------------------------------------------

def test_resolved_session_rejects_further_state_changes():
    session_id, _ = _advance_to("resolved")
    r = client.post(f"/api/v1/scenario-sessions/{session_id}/advance")
    assert r.status_code == 409


# ---------------------------------------------------------------------------
# AuditEntry type regression: from_state and to_state are Optional[str]
# ---------------------------------------------------------------------------

def test_audit_entry_accepts_arbitrary_state_strings():
    """AuditEntry.from_state and to_state accept plain strings, not only SessionState values."""
    from datetime import UTC, datetime
    from app.scenarios.models import AuditActor, AuditEntry
    entry = AuditEntry(
        entry_id="test-entry-id",
        session_id="test-session-id",
        event_type="future_scenario_event",
        actor=AuditActor.system,
        source_description="test_source",
        from_state="future_scenario_state_a",
        to_state="future_scenario_state_b",
        occurred_at=datetime.now(UTC),
    )
    assert entry.from_state == "future_scenario_state_a"
    assert entry.to_state == "future_scenario_state_b"


def test_audit_session_created_from_state_is_none():
    """Session creation audit entry serializes from_state as null and to_state as the initial state string."""
    session_id, _ = _advance_to("initial_stable_presented")
    first_entry = client.get(f"/api/v1/scenario-sessions/{session_id}").json()["audit_history"][0]
    assert first_entry["event_type"] == "session_created"
    assert first_entry["from_state"] is None
    assert first_entry["to_state"] == "initial_stable_presented"


def test_audit_state_strings_match_lifecycle_transitions():
    """AuditEntry from_state and to_state serialize as the correct string values for every CCC-2A transition."""
    session_id, _ = _advance_to("resolved")
    audit = client.get(f"/api/v1/scenario-sessions/{session_id}").json()["audit_history"]
    assert len(audit) == 7
    expected_transitions = [
        (None, "initial_stable_presented"),
        ("initial_stable_presented", "uncertain_presented"),
        ("uncertain_presented", "quality_assessed"),
        ("quality_assessed", "observation_recorded"),
        ("observation_recorded", "task_acknowledged"),
        ("task_acknowledged", "later_stable_presented"),
        ("later_stable_presented", "resolved"),
    ]
    for entry, (expected_from, expected_to) in zip(audit, expected_transitions):
        assert entry["from_state"] == expected_from, (
            f"Event '{entry['event_type']}': expected from_state={expected_from!r}, "
            f"got {entry['from_state']!r}"
        )
        assert entry["to_state"] == expected_to, (
            f"Event '{entry['event_type']}': expected to_state={expected_to!r}, "
            f"got {entry['to_state']!r}"
        )
