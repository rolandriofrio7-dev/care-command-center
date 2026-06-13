from datetime import UTC, datetime
from uuid import uuid4

from app.scenarios.comparison_models import (
    PatternComparisonAnnotation,
    PatternComparisonError,
    PatternComparisonResult,
    PatternConsistencyLabel,
    PatternMarker,
    PatternReading,
    SyntheticPatternEvent,
    SyntheticPatternEventRole,
    SyntheticPatternEventType,
)

_APPROVED_EXPLANATION = (
    "The current synthetic pattern marker is different from the synthetic reference "
    "pattern marker. This is synthetic demonstration data only."
)


def generate_reference_event() -> SyntheticPatternEvent:
    return SyntheticPatternEvent(
        event_id=str(uuid4()),
        event_role=SyntheticPatternEventRole.reference,
        event_type=SyntheticPatternEventType.pattern_snapshot,
        data_mode="synthetic_only",
        pattern_marker=PatternMarker.pattern_alpha,
        consistency_label=PatternConsistencyLabel.consistent,
        context_note=(
            "Synthetic demonstration reference record. "
            "Pattern marker pattern_alpha was assigned to all demonstration readings."
        ),
        readings=[
            PatternReading(
                marker=PatternMarker.pattern_alpha,
                description="Synthetic demonstration reading with pattern marker pattern_alpha.",
            ),
            PatternReading(
                marker=PatternMarker.pattern_alpha,
                description="Synthetic demonstration reading with pattern marker pattern_alpha.",
            ),
            PatternReading(
                marker=PatternMarker.pattern_alpha,
                description="Synthetic demonstration reading with pattern marker pattern_alpha.",
            ),
        ],
        generated_at=datetime.now(UTC),
    )


def generate_current_event() -> SyntheticPatternEvent:
    return SyntheticPatternEvent(
        event_id=str(uuid4()),
        event_role=SyntheticPatternEventRole.current,
        event_type=SyntheticPatternEventType.pattern_snapshot,
        data_mode="synthetic_only",
        pattern_marker=PatternMarker.pattern_beta,
        consistency_label=PatternConsistencyLabel.consistent,
        context_note=(
            "Synthetic demonstration current record. "
            "Pattern marker pattern_beta was assigned to all demonstration readings."
        ),
        readings=[
            PatternReading(
                marker=PatternMarker.pattern_beta,
                description="Synthetic demonstration reading with pattern marker pattern_beta.",
            ),
            PatternReading(
                marker=PatternMarker.pattern_beta,
                description="Synthetic demonstration reading with pattern marker pattern_beta.",
            ),
            PatternReading(
                marker=PatternMarker.pattern_beta,
                description="Synthetic demonstration reading with pattern marker pattern_beta.",
            ),
        ],
        generated_at=datetime.now(UTC),
    )


def compare_synthetic_patterns(
    reference_event: SyntheticPatternEvent,
    current_event: SyntheticPatternEvent,
) -> PatternComparisonAnnotation:
    if reference_event.event_role != SyntheticPatternEventRole.reference:
        raise PatternComparisonError(
            "Reference event role is not 'reference'."
        )
    if current_event.event_role != SyntheticPatternEventRole.current:
        raise PatternComparisonError(
            "Current event role is not 'current'."
        )
    if reference_event.data_mode != "synthetic_only":
        raise PatternComparisonError(
            "Reference event data mode is not 'synthetic_only'."
        )
    if current_event.data_mode != "synthetic_only":
        raise PatternComparisonError(
            "Current event data mode is not 'synthetic_only'."
        )
    if reference_event.event_type != SyntheticPatternEventType.pattern_snapshot:
        raise PatternComparisonError(
            "Reference event type is not 'pattern_snapshot'."
        )
    if current_event.event_type != SyntheticPatternEventType.pattern_snapshot:
        raise PatternComparisonError(
            "Current event type is not 'pattern_snapshot'."
        )
    if reference_event.consistency_label != PatternConsistencyLabel.consistent:
        raise PatternComparisonError(
            "Reference event consistency label is not 'consistent'."
        )
    if current_event.consistency_label != PatternConsistencyLabel.consistent:
        raise PatternComparisonError(
            "Current event consistency label is not 'consistent'."
        )
    if not reference_event.readings:
        raise PatternComparisonError(
            "Reference event has no readings."
        )
    if not current_event.readings:
        raise PatternComparisonError(
            "Current event has no readings."
        )
    if not all(r.marker == reference_event.pattern_marker for r in reference_event.readings):
        raise PatternComparisonError(
            "One or more reference readings do not match the declared reference pattern marker."
        )
    if not all(r.marker == current_event.pattern_marker for r in current_event.readings):
        raise PatternComparisonError(
            "One or more current readings do not match the declared current pattern marker."
        )
    if reference_event.event_id == current_event.event_id:
        raise PatternComparisonError(
            "Reference and current events must have different event IDs."
        )
    if reference_event.pattern_marker == current_event.pattern_marker:
        raise PatternComparisonError(
            "Reference and current events must have different pattern markers."
        )

    return PatternComparisonAnnotation(
        annotation_id=str(uuid4()),
        reference_event_id=reference_event.event_id,
        current_event_id=current_event.event_id,
        reference_pattern_marker=reference_event.pattern_marker,
        current_pattern_marker=current_event.pattern_marker,
        comparison_result=PatternComparisonResult.different_from_reference,
        explanation=_APPROVED_EXPLANATION,
        data_mode="synthetic_only",
        generated_at=datetime.now(UTC),
    )
