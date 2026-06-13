from datetime import UTC, datetime
from uuid import uuid4

from app.scenarios.models import (
    QualityAssessment,
    QualityLabel,
    Reading,
    SignalEventType,
    SignalQualityLabel,
    SyntheticSignalEvent,
    Task,
    TaskStatus,
)


def generate_initial_stable_event() -> SyntheticSignalEvent:
    return SyntheticSignalEvent(
        event_id=str(uuid4()),
        event_type=SignalEventType.initial_stable,
        sensor_id="DEMO-SENSOR-A1",
        data_mode="synthetic_only",
        event_label="consistent_readings",
        context_note=(
            "Initial synthetic demonstration signal. "
            "No movement or placement change detected."
        ),
        readings=[
            Reading(label=SignalQualityLabel.stable, description="baseline"),
            Reading(label=SignalQualityLabel.stable, description="baseline"),
            Reading(label=SignalQualityLabel.stable, description="baseline"),
        ],
        generated_at=datetime.now(UTC),
    )


def generate_uncertain_event() -> SyntheticSignalEvent:
    return SyntheticSignalEvent(
        event_id=str(uuid4()),
        event_type=SignalEventType.uncertain,
        sensor_id="DEMO-SENSOR-A1",
        data_mode="synthetic_only",
        event_label="inconsistent_pattern",
        context_note=(
            "Simulated placement change detected. "
            "Readings became inconsistent in this demonstration scenario."
        ),
        readings=[
            Reading(label=SignalQualityLabel.stable, description="baseline"),
            Reading(label=SignalQualityLabel.inconsistent, description="departure_from_baseline"),
            Reading(label=SignalQualityLabel.uncertain, description="erratic"),
            Reading(label=SignalQualityLabel.inconsistent, description="departure_from_baseline"),
        ],
        generated_at=datetime.now(UTC),
    )


def generate_later_stable_event() -> SyntheticSignalEvent:
    return SyntheticSignalEvent(
        event_id=str(uuid4()),
        event_type=SignalEventType.later_stable,
        sensor_id="DEMO-SENSOR-A1",
        data_mode="synthetic_only",
        event_label="readings_consistent_again",
        context_note=(
            "Simulated sensor readings returned to a consistent pattern "
            "following the placement check in this demonstration scenario."
        ),
        readings=[
            Reading(label=SignalQualityLabel.stable, description="baseline"),
            Reading(label=SignalQualityLabel.stable, description="baseline"),
            Reading(label=SignalQualityLabel.stable, description="baseline"),
        ],
        generated_at=datetime.now(UTC),
    )


def generate_placement_check_task(session_id: str) -> Task:
    return Task(
        task_id=str(uuid4()),
        session_id=session_id,
        task_type="placement_check",
        prompt=(
            "Check sensor placement and document what you observe. "
            "Note whether clothing, movement, or other factors may have affected sensor contact."
        ),
        status=TaskStatus.pending,
        data_mode="synthetic_only",
        created_at=datetime.now(UTC),
        acknowledged_at=None,
    )


def assess_signal_quality(event: SyntheticSignalEvent) -> QualityAssessment:
    if event.event_type == SignalEventType.uncertain:
        return QualityAssessment(
            quality=QualityLabel.uncertain,
            reason=(
                "The simulated readings show an inconsistent pattern. "
                "This may indicate sensor placement interference in this demonstration scenario. "
                "This is synthetic demonstration data only."
            ),
            observation_prompt=(
                "Check sensor placement and document what you observe. "
                "Note whether clothing, movement, or other factors may have affected sensor contact."
            ),
            data_mode="synthetic_only",
        )
    return QualityAssessment(
        quality=QualityLabel.consistent,
        reason=(
            "The simulated readings show a consistent pattern in this demonstration scenario. "
            "This is synthetic demonstration data only."
        ),
        observation_prompt=(
            "No placement check is indicated in this demonstration scenario."
        ),
        data_mode="synthetic_only",
    )
