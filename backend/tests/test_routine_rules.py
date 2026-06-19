import pytest

from app.scenarios.routine_models import (
    RoutineConsistencyAssessmentError,
    RoutineConsistencyLabel,
    RoutineDimension,
    RoutineDimensionStatus,
    RoutineEventType,
    RoutineReadingLabel,
    RoutineSnapshotEvent,
    RoutineReading,
)
from app.scenarios.routine_rules import (
    assess_dimension_drift,
    assess_routine_consistency,
    generate_routine_snapshot_event,
)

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


def test_generate_routine_snapshot_event_has_synthetic_data_mode():
    event = generate_routine_snapshot_event()
    assert event.data_mode == "synthetic_only"


def test_generate_routine_snapshot_event_type_is_routine_snapshot():
    event = generate_routine_snapshot_event()
    assert event.event_type == RoutineEventType.routine_snapshot


def test_generate_routine_snapshot_event_readings_are_non_empty():
    event = generate_routine_snapshot_event()
    assert len(event.readings) > 0


def test_generate_routine_snapshot_all_readings_have_consistent_label():
    event = generate_routine_snapshot_event()
    for reading in event.readings:
        assert reading.label == RoutineReadingLabel.consistent


def test_consistency_assessment_of_valid_event_returns_consistent():
    event = generate_routine_snapshot_event()
    assessment = assess_routine_consistency(event)
    assert assessment.consistency == RoutineConsistencyLabel.consistent


def test_consistency_assessment_result_has_synthetic_data_mode():
    event = generate_routine_snapshot_event()
    assessment = assess_routine_consistency(event)
    assert assessment.data_mode == "synthetic_only"


def test_consistency_assessment_contains_no_prohibited_language():
    event = generate_routine_snapshot_event()
    assessment = assess_routine_consistency(event)
    combined = (assessment.reason + " " + assessment.observation_prompt).lower()
    for term in _PROHIBITED:
        assert term not in combined, (
            f"Prohibited term '{term}' found in consistency assessment output"
        )


def test_consistency_assessment_raises_on_empty_readings():
    from datetime import UTC, datetime
    from uuid import uuid4
    event = RoutineSnapshotEvent(
        event_id=str(uuid4()),
        event_type=RoutineEventType.routine_snapshot,
        sensor_id="DEMO-SENSOR-A1",
        data_mode="synthetic_only",
        event_label="consistent_pattern",
        context_note="test",
        readings=[],
        generated_at=datetime.now(UTC),
    )
    with pytest.raises(RoutineConsistencyAssessmentError):
        assess_routine_consistency(event)


def test_consistency_assessment_raises_on_wrong_event_type():
    from datetime import UTC, datetime
    from uuid import uuid4

    class _FakeEventType(str):
        pass

    event = RoutineSnapshotEvent(
        event_id=str(uuid4()),
        event_type=RoutineEventType.routine_snapshot,
        sensor_id="DEMO-SENSOR-A1",
        data_mode="synthetic_only",
        event_label="consistent_pattern",
        context_note="test",
        readings=[RoutineReading(label=RoutineReadingLabel.consistent, description="baseline")],
        generated_at=datetime.now(UTC),
    )
    # Force the event_type to a wrong value via model_copy
    bad_event = event.model_copy(update={"event_type": "wrong_type"})
    with pytest.raises(RoutineConsistencyAssessmentError):
        assess_routine_consistency(bad_event)


def test_consistency_assessment_raises_when_reading_label_is_not_consistent():
    from datetime import UTC, datetime
    from uuid import uuid4
    event = RoutineSnapshotEvent(
        event_id=str(uuid4()),
        event_type=RoutineEventType.routine_snapshot,
        sensor_id="DEMO-SENSOR-A1",
        data_mode="synthetic_only",
        event_label="consistent_pattern",
        context_note="test",
        readings=[
            RoutineReading(label=RoutineReadingLabel.consistent, description="baseline"),
        ],
        generated_at=datetime.now(UTC),
    )
    # Force a non-consistent reading label via a raw dict
    bad_event = event.model_copy(
        update={"readings": [RoutineReading.model_construct(label="no_data", description="x")]}
    )
    with pytest.raises(RoutineConsistencyAssessmentError):
        assess_routine_consistency(bad_event)


def test_consistency_assessment_raises_on_wrong_data_mode():
    from datetime import UTC, datetime
    from uuid import uuid4
    event = RoutineSnapshotEvent(
        event_id=str(uuid4()),
        event_type=RoutineEventType.routine_snapshot,
        sensor_id="DEMO-SENSOR-A1",
        data_mode="real_data",
        event_label="consistent_pattern",
        context_note="test",
        readings=[RoutineReading(label=RoutineReadingLabel.consistent, description="baseline")],
        generated_at=datetime.now(UTC),
    )
    with pytest.raises(RoutineConsistencyAssessmentError):
        assess_routine_consistency(event)


def _make_feeding_dimension(current_time: str) -> RoutineDimension:
    return RoutineDimension(
        name="Feeding",
        expected_time="12:00",
        threshold_minutes=30,
        current_time=current_time,
        status=RoutineDimensionStatus.verified,
        data_mode="synthetic_only",
    )


def test_dimension_drift_within_threshold_is_verified():
    result = assess_dimension_drift(_make_feeding_dimension("12:15"))
    assert result.status == RoutineDimensionStatus.verified


def test_dimension_drift_beyond_threshold_is_unverified():
    result = assess_dimension_drift(_make_feeding_dimension("12:31"))
    assert result.status == RoutineDimensionStatus.unverified


def test_dimension_drift_exact_boundary_is_verified():
    result = assess_dimension_drift(_make_feeding_dimension("12:30"))
    assert result.status == RoutineDimensionStatus.verified


def test_dimension_drift_output_contains_no_prohibited_language():
    result = assess_dimension_drift(_make_feeding_dimension("12:31"))
    string_fields = [
        result.name,
        result.expected_time,
        result.current_time,
        result.status.value,
        result.data_mode,
    ]
    combined = " ".join(string_fields).lower()
    for term in _PROHIBITED:
        assert term not in combined, (
            f"Prohibited term '{term}' found in RoutineDimension output"
        )


def test_dimension_output_has_no_severity_score_or_alert_fields():
    result = assess_dimension_drift(_make_feeding_dimension("12:31"))
    fields = set(RoutineDimension.model_fields)
    assert "severity" not in fields
    assert "score" not in fields
    assert "alert" not in fields
