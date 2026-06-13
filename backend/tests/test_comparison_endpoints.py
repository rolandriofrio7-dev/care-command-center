from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.scenarios.comparison_models import PatternComparisonError
from app.scenarios.comparison_repository import (
    clear_all_comparison_sessions,
    get_comparison_session,
)
from app.scenarios.repository import clear_all_sessions
from app.scenarios.routine_repository import (
    clear_all_routine_sessions,
    get_routine_session,
)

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
    "atypical",
    "divergence",
    "baseline",
    "expected pattern",
    "outside",
    "concerning",
    "significant change",
    "unusual",
    "deviation",
    "healthy",
    "better",
    "worse",
    "improvement",
    "deterioration",
    "severity",
    "threshold",
    "score",
    "recommend",
    "advice",
]


@pytest.fixture(autouse=True)
def reset_all_sessions():
    clear_all_comparison_sessions()
    clear_all_sessions()
    clear_all_routine_sessions()
    yield
    clear_all_comparison_sessions()
    clear_all_sessions()
    clear_all_routine_sessions()


# ---------------------------------------------------------------------------
# Lifecycle helper
# ---------------------------------------------------------------------------

def _advance_comparison_to(target: str) -> tuple[str, dict]:
    r = client.post("/api/v1/comparison-sessions")
    assert r.status_code == 201, f"session creation failed: {r.text}"
    session_id = r.json()["session_id"]

    if target == "comparison_initiated":
        return session_id, r.json()

    r = client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    assert r.status_code == 200, f"pattern comparison failed: {r.text}"

    if target == "comparison_recorded":
        return session_id, r.json()

    r = client.post(
        f"/api/v1/comparison-sessions/{session_id}/observations",
        json={"observation_text": "Pattern markers were documented as part of the demonstration."},
    )
    assert r.status_code == 201, f"observation failed: {r.text}"

    if target == "observation_recorded":
        return session_id, r.json()

    r = client.post(f"/api/v1/comparison-sessions/{session_id}/resolve")
    assert r.status_code == 200, f"resolve failed: {r.text}"

    if target == "resolved":
        return session_id, r.json()

    raise ValueError(f"Unknown target state: {target}")


# ---------------------------------------------------------------------------
# Session creation (5)
# ---------------------------------------------------------------------------

def test_comparison_session_creation_returns_201():
    r = client.post("/api/v1/comparison-sessions")
    assert r.status_code == 201


def test_comparison_session_has_correct_scenario_type():
    r = client.post("/api/v1/comparison-sessions")
    assert r.json()["scenario_type"] == "reference_pattern_comparison"


def test_comparison_session_initial_state_is_comparison_initiated():
    r = client.post("/api/v1/comparison-sessions")
    assert r.json()["state"] == "comparison_initiated"


def test_comparison_session_has_synthetic_data_mode():
    r = client.post("/api/v1/comparison-sessions")
    assert r.json()["data_mode"] == "synthetic_only"


def test_comparison_session_has_both_reference_and_current_events():
    r = client.post("/api/v1/comparison-sessions")
    data = r.json()
    assert data["reference_event"]["event_role"] == "reference"
    assert data["current_event"]["event_role"] == "current"
    assert data["reference_event"]["event_id"] != data["current_event"]["event_id"]
    assert data["reference_event"]["pattern_marker"] != data["current_event"]["pattern_marker"]


# ---------------------------------------------------------------------------
# Session retrieval (3)
# ---------------------------------------------------------------------------

def test_get_comparison_session_returns_200():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}")
    assert r.status_code == 200


def test_get_comparison_session_returns_404_for_unknown_id():
    r = client.get("/api/v1/comparison-sessions/00000000-0000-0000-0000-000000000000")
    assert r.status_code == 404


def test_get_comparison_session_does_not_mutate_state():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    before = client.get(f"/api/v1/comparison-sessions/{session_id}").json()
    client.get(f"/api/v1/comparison-sessions/{session_id}")
    after = client.get(f"/api/v1/comparison-sessions/{session_id}").json()
    assert before["state"] == after["state"]
    assert len(before["audit_history"]) == len(after["audit_history"])


# ---------------------------------------------------------------------------
# Repository isolation (8)
# ---------------------------------------------------------------------------

def test_comparison_session_id_not_retrievable_via_scenario_sessions():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.get(f"/api/v1/scenario-sessions/{session_id}")
    assert r.status_code == 404


def test_comparison_session_id_not_retrievable_via_routine_sessions():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.get(f"/api/v1/routine-sessions/{session_id}")
    assert r.status_code == 404


def test_ccc2a_session_id_not_retrievable_via_comparison_sessions():
    r = client.post("/api/v1/scenario-sessions")
    ccc2a_id = r.json()["session_id"]
    r2 = client.get(f"/api/v1/comparison-sessions/{ccc2a_id}")
    assert r2.status_code == 404


def test_ccc2b_session_id_not_retrievable_via_comparison_sessions():
    r = client.post("/api/v1/routine-sessions")
    ccc2b_id = r.json()["session_id"]
    r2 = client.get(f"/api/v1/comparison-sessions/{ccc2b_id}")
    assert r2.status_code == 404


def test_clearing_comparison_repository_does_not_clear_ccc2a_repository():
    from app.scenarios.repository import get_session
    r = client.post("/api/v1/scenario-sessions")
    ccc2a_id = r.json()["session_id"]
    clear_all_comparison_sessions()
    assert get_session(ccc2a_id) is not None


def test_clearing_comparison_repository_does_not_clear_ccc2b_repository():
    r = client.post("/api/v1/routine-sessions")
    ccc2b_id = r.json()["session_id"]
    clear_all_comparison_sessions()
    assert get_routine_session(ccc2b_id) is not None


def test_clearing_ccc2a_repository_does_not_clear_comparison_repository():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    clear_all_sessions()
    assert get_comparison_session(session_id) is not None


def test_clearing_ccc2b_repository_does_not_clear_comparison_repository():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    clear_all_routine_sessions()
    assert get_comparison_session(session_id) is not None


# ---------------------------------------------------------------------------
# Pattern comparison (9)
# ---------------------------------------------------------------------------

def test_pattern_comparison_returns_200_from_comparison_initiated():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    assert r.status_code == 200


def test_pattern_comparison_state_advances_to_comparison_recorded():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    assert r.json()["state"] == "comparison_recorded"


def test_pattern_comparison_result_is_different_from_reference():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    assert r.json()["comparison_annotation"]["comparison_result"] == "different_from_reference"


def test_pattern_comparison_annotation_has_synthetic_data_mode():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    assert r.json()["comparison_annotation"]["data_mode"] == "synthetic_only"


def test_pattern_comparison_annotation_records_both_marker_values():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    ann = r.json()["comparison_annotation"]
    assert ann["reference_pattern_marker"] == "pattern_alpha"
    assert ann["current_pattern_marker"] == "pattern_beta"


def test_pattern_comparison_from_wrong_state_returns_409():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    assert r.status_code == 409


def test_pattern_comparison_failure_returns_409_with_neutral_message():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    with patch(
        "app.scenarios.comparison_router.compare_synthetic_patterns",
        side_effect=PatternComparisonError("injected failure"),
    ):
        r = client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    assert r.status_code == 409
    assert "could not be completed" in r.json()["detail"]


def test_pattern_comparison_failure_does_not_change_state():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    with patch(
        "app.scenarios.comparison_router.compare_synthetic_patterns",
        side_effect=PatternComparisonError("injected failure"),
    ):
        client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    session = client.get(f"/api/v1/comparison-sessions/{session_id}").json()
    assert session["state"] == "comparison_initiated"
    assert session["comparison_annotation"] is None


def test_pattern_comparison_failure_does_not_append_audit_entry():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    audit_before = client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    with patch(
        "app.scenarios.comparison_router.compare_synthetic_patterns",
        side_effect=PatternComparisonError("injected failure"),
    ):
        client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    audit_after = client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    assert len(audit_after) == len(audit_before)


# ---------------------------------------------------------------------------
# Care-plan retrieval (9)
# ---------------------------------------------------------------------------

def test_get_care_plan_returns_200_from_comparison_recorded():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    assert r.status_code == 200


def test_get_care_plan_returns_200_from_observation_recorded():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    assert r.status_code == 200


def test_get_care_plan_returns_200_from_resolved():
    session_id, _ = _advance_comparison_to("resolved")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    assert r.status_code == 200


def test_get_care_plan_excerpt_id_is_demo_cp_comparison_001():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    assert r.json()["care_plan_excerpt"]["excerpt_id"] == "DEMO-CP-COMPARISON-001"


def test_get_care_plan_relevant_to_is_reference_pattern_comparison():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    assert r.json()["care_plan_excerpt"]["relevant_to"] == "reference_pattern_comparison"


def test_get_care_plan_has_synthetic_data_mode():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    assert r.json()["care_plan_excerpt"]["data_mode"] == "synthetic_only"


def test_get_care_plan_content_matches_approved_contract():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    content = r.json()["care_plan_excerpt"]["content"]
    assert "SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED" in content
    assert "Synthetic Pattern Comparison Record Format" in content
    assert "two synthetic pattern records side by side" in content
    assert "does not explain why they differ or assign meaning to the difference" in content
    assert "provided only for development and illustration" in content


def test_comparison_care_plan_contains_no_prohibited_language():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    excerpt = r.json()["care_plan_excerpt"]
    combined = (excerpt["content"] + " " + excerpt["source_label"] + " " + excerpt["title"]).lower()
    for term in _PROHIBITED:
        assert term not in combined, f"Prohibited term '{term}' in care-plan content"


def test_get_care_plan_returns_409_from_comparison_initiated():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    assert r.status_code == 409


# ---------------------------------------------------------------------------
# Observations (8)
# ---------------------------------------------------------------------------

def test_record_observation_returns_201():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.post(
        f"/api/v1/comparison-sessions/{session_id}/observations",
        json={"observation_text": "Reviewed both synthetic records."},
    )
    assert r.status_code == 201


def test_record_observation_state_advances_to_observation_recorded():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.post(
        f"/api/v1/comparison-sessions/{session_id}/observations",
        json={"observation_text": "Reviewed both synthetic records."},
    )
    assert r.json()["state"] == "observation_recorded"


def test_record_observation_attributed_to_caregiver():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.post(
        f"/api/v1/comparison-sessions/{session_id}/observations",
        json={"observation_text": "Reviewed both synthetic records."},
    )
    assert r.json()["observation"]["attributed_to"] == "caregiver"


def test_record_observation_stored_verbatim():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.post(
        f"/api/v1/comparison-sessions/{session_id}/observations",
        json={"observation_text": "  Pattern check done.  "},
    )
    assert r.json()["observation"]["observation_text"] == "Pattern check done."


def test_record_observation_from_wrong_state_returns_409():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.post(
        f"/api/v1/comparison-sessions/{session_id}/observations",
        json={"observation_text": "Too early."},
    )
    assert r.status_code == 409


def test_empty_observation_returns_422():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.post(
        f"/api/v1/comparison-sessions/{session_id}/observations",
        json={"observation_text": ""},
    )
    assert r.status_code == 422


def test_whitespace_only_observation_returns_422():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.post(
        f"/api/v1/comparison-sessions/{session_id}/observations",
        json={"observation_text": "   "},
    )
    assert r.status_code == 422


def test_observation_exceeding_1000_chars_returns_422():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.post(
        f"/api/v1/comparison-sessions/{session_id}/observations",
        json={"observation_text": "x" * 1001},
    )
    assert r.status_code == 422


# ---------------------------------------------------------------------------
# Summary (14)
# ---------------------------------------------------------------------------

def test_get_summary_returns_200_from_observation_recorded():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    assert r.status_code == 200


def test_get_summary_returns_200_from_resolved():
    session_id, _ = _advance_comparison_to("resolved")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    assert r.status_code == 200


def test_get_summary_returns_409_from_comparison_initiated():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    assert r.status_code == 409


def test_get_summary_returns_409_from_comparison_recorded():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    assert r.status_code == 409


def test_get_summary_reference_pattern_record_exact_wording():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    expected = (
        "A synthetic reference record was documented with pattern marker pattern_alpha "
        "across all demonstration readings."
    )
    assert r.json()["summary"]["reference_pattern_record"] == expected


def test_get_summary_current_pattern_record_exact_wording():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    expected = (
        "A synthetic current record was documented with pattern marker pattern_beta "
        "across all demonstration readings."
    )
    assert r.json()["summary"]["current_pattern_record"] == expected


def test_get_summary_comparison_annotation_record_exact_wording():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    expected = (
        "The deterministic rule found that the current synthetic pattern marker is "
        "different from the synthetic reference pattern marker."
    )
    assert r.json()["summary"]["comparison_annotation_record"] == expected


def test_get_summary_record_review_points_exact_wording():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    points = r.json()["summary"]["record_review_points"]
    assert len(points) == 4
    assert points[0] == (
        "The synthetic reference record and current record are each preserved "
        "with their pattern markers."
    )
    assert points[1] == (
        "The comparison result documents only that the two synthetic pattern markers differ."
    )
    assert points[2] == (
        "The caregiver observation is preserved verbatim and attributed to the caregiver."
    )
    assert points[3] == "The synthetic care-plan reference is attached."


def test_get_summary_record_note_exact_wording():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    expected = (
        "This summary organizes synthetic demonstration information for the caregiver's records."
    )
    assert r.json()["summary"]["record_note"] == expected


def test_get_summary_caregiver_observation_attributed_to_caregiver():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    obs = r.json()["summary"]["caregiver_observation"]
    assert obs["attributed_to"] == "caregiver"
    assert obs["text"]


def test_get_summary_caregiver_observation_text_matches_submitted():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    submitted = "Both synthetic records were reviewed and documented."
    client.post(
        f"/api/v1/comparison-sessions/{session_id}/observations",
        json={"observation_text": submitted},
    )
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    assert r.json()["summary"]["caregiver_observation"]["text"] == submitted


def test_get_summary_care_plan_reference_excerpt_id_is_correct():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    ref = r.json()["summary"]["care_plan_reference"]
    assert ref["excerpt_id"] == "DEMO-CP-COMPARISON-001"


def test_get_summary_data_mode_is_synthetic_only():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    assert r.json()["summary"]["data_mode"] == "synthetic_only"


def test_get_summary_is_idempotent_state_and_audit_unchanged():
    session_id, _ = _advance_comparison_to("observation_recorded")
    audit_len = len(
        client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    )
    r1 = client.get(f"/api/v1/comparison-sessions/{session_id}/summary").json()
    r2 = client.get(f"/api/v1/comparison-sessions/{session_id}/summary").json()
    assert r1["summary"]["reference_pattern_record"] == r2["summary"]["reference_pattern_record"]
    assert r1["summary"]["record_note"] == r2["summary"]["record_note"]
    assert r1["state"] == r2["state"]
    after = client.get(f"/api/v1/comparison-sessions/{session_id}").json()
    assert len(after["audit_history"]) == audit_len


# ---------------------------------------------------------------------------
# Resolution (6)
# ---------------------------------------------------------------------------

def test_resolve_returns_200_from_observation_recorded():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/resolve")
    assert r.status_code == 200


def test_resolve_state_advances_to_resolved():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/resolve")
    assert r.json()["state"] == "resolved"


def test_resolve_from_comparison_initiated_returns_409():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/resolve")
    assert r.status_code == 409


def test_resolve_from_comparison_recorded_returns_409():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/resolve")
    assert r.status_code == 409


def test_resolve_from_resolved_state_returns_409():
    session_id, _ = _advance_comparison_to("resolved")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/resolve")
    assert r.status_code == 409


def test_post_resolve_all_state_changing_endpoints_rejected():
    session_id, _ = _advance_comparison_to("resolved")
    assert (
        client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison").status_code
        == 409
    )
    assert (
        client.post(
            f"/api/v1/comparison-sessions/{session_id}/observations",
            json={"observation_text": "Late note."},
        ).status_code
        == 409
    )
    assert (
        client.post(f"/api/v1/comparison-sessions/{session_id}/resolve").status_code == 409
    )


# ---------------------------------------------------------------------------
# Audit (11)
# ---------------------------------------------------------------------------

def test_complete_lifecycle_produces_four_audit_entries():
    session_id, _ = _advance_comparison_to("resolved")
    audit = client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    assert len(audit) == 4


def test_audit_entry_0_is_comparison_session_created():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    audit = client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    assert audit[0]["event_type"] == "comparison_session_created"


def test_audit_entry_0_from_null_to_comparison_initiated():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    audit = client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    assert audit[0]["from_state"] is None
    assert audit[0]["to_state"] == "comparison_initiated"


def test_audit_entry_1_is_pattern_comparison_recorded():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    audit = client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    assert audit[1]["event_type"] == "pattern_comparison_recorded"


def test_audit_entry_1_actor_is_system_source_is_deterministic_rule():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    audit = client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    assert audit[1]["actor"] == "system"
    assert audit[1]["source_description"] == "deterministic_rule"


def test_audit_entry_2_is_observation_recorded_actor_is_caregiver():
    session_id, _ = _advance_comparison_to("observation_recorded")
    audit = client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    assert audit[2]["event_type"] == "observation_recorded"
    assert audit[2]["actor"] == "caregiver"


def test_audit_entry_3_is_comparison_session_resolved_source_is_caregiver_action():
    session_id, _ = _advance_comparison_to("resolved")
    audit = client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    assert audit[3]["event_type"] == "comparison_session_resolved"
    assert audit[3]["source_description"] == "caregiver_action"


def test_audit_all_actors_and_sources_match_contract():
    session_id, _ = _advance_comparison_to("resolved")
    audit = client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    assert audit[0]["actor"] == "system"
    assert audit[0]["source_description"] == "scenario_engine"
    assert audit[1]["actor"] == "system"
    assert audit[1]["source_description"] == "deterministic_rule"
    assert audit[2]["actor"] == "caregiver"
    assert audit[2]["source_description"] == "caregiver_input"
    assert audit[3]["actor"] == "caregiver"
    assert audit[3]["source_description"] == "caregiver_action"


def test_first_audit_entry_remains_unchanged_through_lifecycle():
    session_id, _ = _advance_comparison_to("comparison_initiated")
    first_entry = client.get(
        f"/api/v1/comparison-sessions/{session_id}"
    ).json()["audit_history"][0]

    _advance_comparison_to_from(session_id, "comparison_initiated", "resolved")

    audit_final = client.get(
        f"/api/v1/comparison-sessions/{session_id}"
    ).json()["audit_history"]
    assert audit_final[0] == first_entry


def _advance_comparison_to_from(session_id: str, from_state: str, target: str) -> None:
    if from_state == "comparison_initiated" and target in (
        "comparison_recorded", "observation_recorded", "resolved"
    ):
        client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    if from_state in ("comparison_initiated", "comparison_recorded") and target in (
        "observation_recorded", "resolved"
    ):
        client.post(
            f"/api/v1/comparison-sessions/{session_id}/observations",
            json={"observation_text": "Continued from prior state."},
        )
    if target == "resolved":
        client.post(f"/api/v1/comparison-sessions/{session_id}/resolve")


def test_comparison_session_with_audit_history_has_synthetic_data_mode():
    session_id, _ = _advance_comparison_to("resolved")
    session = client.get(f"/api/v1/comparison-sessions/{session_id}").json()
    assert session["data_mode"] == "synthetic_only"
    assert len(session["audit_history"]) == 4


def test_get_operations_do_not_append_audit_entries():
    session_id, _ = _advance_comparison_to("observation_recorded")
    audit_len = len(
        client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    )
    client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    client.get(f"/api/v1/comparison-sessions/{session_id}")
    after = client.get(f"/api/v1/comparison-sessions/{session_id}").json()
    assert len(after["audit_history"]) == audit_len


# ---------------------------------------------------------------------------
# Safety and schema (5)
# ---------------------------------------------------------------------------

def test_comparison_session_has_no_alert_task_severity_or_recommendation_fields():
    r = client.post("/api/v1/comparison-sessions")
    data = r.json()
    assert "alert" not in data or data.get("alert") is None
    assert "task" not in data or data.get("task") is None
    assert "severity" not in data
    assert "recommendation" not in data


def test_pattern_comparison_annotation_contains_no_prohibited_language():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    r = client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    # Already in comparison_recorded from _advance; need a fresh session
    session_id2, _ = _advance_comparison_to("comparison_initiated")
    r = client.post(f"/api/v1/comparison-sessions/{session_id2}/pattern-comparison")
    ann = r.json()["comparison_annotation"]
    combined = ann["explanation"].lower()
    for term in _PROHIBITED:
        assert term not in combined, f"Prohibited term '{term}' in annotation explanation"


def test_comparison_summary_contains_no_prohibited_language():
    session_id, _ = _advance_comparison_to("observation_recorded")
    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    summary = r.json()["summary"]
    combined = (
        summary["reference_pattern_record"]
        + " "
        + summary["current_pattern_record"]
        + " "
        + summary["comparison_annotation_record"]
        + " "
        + " ".join(summary["record_review_points"])
        + " "
        + summary["record_note"]
    ).lower()
    for term in _PROHIBITED:
        assert term not in combined, f"Prohibited term '{term}' in summary content"


def test_all_comparison_domain_responses_use_synthetic_data_mode():
    session_id, _ = _advance_comparison_to("comparison_initiated")

    r = client.post("/api/v1/comparison-sessions")
    assert r.json()["data_mode"] == "synthetic_only"

    r = client.post(f"/api/v1/comparison-sessions/{session_id}/pattern-comparison")
    assert r.json()["data_mode"] == "synthetic_only"
    assert r.json()["comparison_annotation"]["data_mode"] == "synthetic_only"

    r = client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    assert r.json()["data_mode"] == "synthetic_only"
    assert r.json()["care_plan_excerpt"]["data_mode"] == "synthetic_only"

    r = client.post(
        f"/api/v1/comparison-sessions/{session_id}/observations",
        json={"observation_text": "All demonstration records reviewed."},
    )
    assert r.json()["data_mode"] == "synthetic_only"
    assert r.json()["observation"]["data_mode"] == "synthetic_only"

    r = client.get(f"/api/v1/comparison-sessions/{session_id}/summary")
    assert r.json()["data_mode"] == "synthetic_only"
    assert r.json()["summary"]["data_mode"] == "synthetic_only"

    r = client.post(f"/api/v1/comparison-sessions/{session_id}/resolve")
    assert r.json()["data_mode"] == "synthetic_only"


def test_get_care_plan_is_idempotent_state_and_audit_unchanged():
    session_id, _ = _advance_comparison_to("comparison_recorded")
    audit_len = len(
        client.get(f"/api/v1/comparison-sessions/{session_id}").json()["audit_history"]
    )
    state_before = client.get(f"/api/v1/comparison-sessions/{session_id}").json()["state"]
    client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    client.get(f"/api/v1/comparison-sessions/{session_id}/care-plan")
    after = client.get(f"/api/v1/comparison-sessions/{session_id}").json()
    assert after["state"] == state_before
    assert len(after["audit_history"]) == audit_len
