from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.scenarios.routine_models import (
    RoutineConsistencyAssessment,
    RoutineConsistencyAssessmentError,
    RoutineConsistencyLabel,
    RoutineDimension,
    RoutineDimensionStatus,
    RoutineEventType,
    RoutineReading,
    RoutineReadingLabel,
    RoutineSnapshotEvent,
)


def generate_routine_snapshot_event() -> RoutineSnapshotEvent:
    return RoutineSnapshotEvent(
        event_id=str(uuid4()),
        event_type=RoutineEventType.routine_snapshot,
        sensor_id="DEMO-SENSOR-A1",
        data_mode="synthetic_only",
        event_label="consistent_pattern",
        context_note=(
            "Synthetic routine demonstration snapshot. "
            "Readings reflect a consistent label pattern across the demonstration event."
        ),
        readings=[
            RoutineReading(label=RoutineReadingLabel.consistent, description="baseline"),
            RoutineReading(label=RoutineReadingLabel.consistent, description="baseline"),
            RoutineReading(label=RoutineReadingLabel.consistent, description="baseline"),
        ],
        generated_at=datetime.now(UTC),
    )


def assess_routine_consistency(event: RoutineSnapshotEvent) -> RoutineConsistencyAssessment:
    if event.event_type != RoutineEventType.routine_snapshot:
        raise RoutineConsistencyAssessmentError(
            "Event type is not supported for routine consistency assessment."
        )
    if event.data_mode != "synthetic_only":
        raise RoutineConsistencyAssessmentError(
            "Event data mode is not synthetic_only."
        )
    if not event.readings:
        raise RoutineConsistencyAssessmentError(
            "Event has no readings to assess."
        )
    if not all(r.label == RoutineReadingLabel.consistent for r in event.readings):
        raise RoutineConsistencyAssessmentError(
            "One or more readings do not carry the consistent-pattern label."
        )
    return RoutineConsistencyAssessment(
        consistency=RoutineConsistencyLabel.consistent,
        reason=(
            "All provided synthetic readings use the consistent-pattern label "
            "in this demonstration event. "
            "This is synthetic demonstration data only."
        ),
        observation_prompt=(
            "Document what you observed during this routine demonstration check. "
            "Note the approximate time and any conditions you consider relevant."
        ),
        data_mode="synthetic_only",
    )


def assess_dimension_drift(dimension: RoutineDimension) -> RoutineDimension:
    # Same-day comparison only; cross-midnight handling is a future consideration.
    expected = datetime.strptime(dimension.expected_time, "%H:%M")
    current = datetime.strptime(dimension.current_time, "%H:%M")
    threshold_limit = expected + timedelta(minutes=dimension.threshold_minutes)
    if current > threshold_limit:
        status = RoutineDimensionStatus.unverified
    else:
        status = RoutineDimensionStatus.verified
    return dimension.model_copy(update={"status": status})
