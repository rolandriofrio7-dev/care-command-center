import pytest

from app.scenarios.comparison_models import (
    PatternComparisonError,
    PatternComparisonResult,
    PatternConsistencyLabel,
    PatternMarker,
    PatternReading,
    SyntheticPatternEventRole,
    SyntheticPatternEventType,
)
from app.scenarios.comparison_rules import (
    compare_synthetic_patterns,
    generate_current_event,
    generate_reference_event,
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


# ---------------------------------------------------------------------------
# Reference event generator (6)
# ---------------------------------------------------------------------------

def test_generate_reference_event_has_synthetic_data_mode():
    event = generate_reference_event()
    assert event.data_mode == "synthetic_only"


def test_generate_reference_event_type_is_pattern_snapshot():
    event = generate_reference_event()
    assert event.event_type == SyntheticPatternEventType.pattern_snapshot


def test_generate_reference_event_role_is_reference():
    event = generate_reference_event()
    assert event.event_role == SyntheticPatternEventRole.reference


def test_generate_reference_event_readings_are_non_empty():
    event = generate_reference_event()
    assert len(event.readings) > 0


def test_generate_reference_event_all_readings_match_declared_marker():
    event = generate_reference_event()
    for reading in event.readings:
        assert reading.marker == event.pattern_marker


def test_generate_reference_event_consistency_label_is_consistent():
    event = generate_reference_event()
    assert event.consistency_label == PatternConsistencyLabel.consistent


# ---------------------------------------------------------------------------
# Current event generator (6)
# ---------------------------------------------------------------------------

def test_generate_current_event_has_synthetic_data_mode():
    event = generate_current_event()
    assert event.data_mode == "synthetic_only"


def test_generate_current_event_type_is_pattern_snapshot():
    event = generate_current_event()
    assert event.event_type == SyntheticPatternEventType.pattern_snapshot


def test_generate_current_event_role_is_current():
    event = generate_current_event()
    assert event.event_role == SyntheticPatternEventRole.current


def test_generate_current_event_readings_are_non_empty():
    event = generate_current_event()
    assert len(event.readings) > 0


def test_generate_current_event_all_readings_match_declared_marker():
    event = generate_current_event()
    for reading in event.readings:
        assert reading.marker == event.pattern_marker


def test_generate_current_event_consistency_label_is_consistent():
    event = generate_current_event()
    assert event.consistency_label == PatternConsistencyLabel.consistent


# ---------------------------------------------------------------------------
# Cross-generator (1)
# ---------------------------------------------------------------------------

def test_reference_and_current_events_have_different_pattern_markers():
    ref = generate_reference_event()
    cur = generate_current_event()
    assert ref.pattern_marker != cur.pattern_marker


# ---------------------------------------------------------------------------
# Comparison rule — success (3)
# ---------------------------------------------------------------------------

def test_compare_synthetic_patterns_returns_different_from_reference():
    ref = generate_reference_event()
    cur = generate_current_event()
    annotation = compare_synthetic_patterns(ref, cur)
    assert annotation.comparison_result == PatternComparisonResult.different_from_reference


def test_comparison_annotation_has_synthetic_data_mode():
    ref = generate_reference_event()
    cur = generate_current_event()
    annotation = compare_synthetic_patterns(ref, cur)
    assert annotation.data_mode == "synthetic_only"


def test_comparison_explanation_matches_approved_wording():
    ref = generate_reference_event()
    cur = generate_current_event()
    annotation = compare_synthetic_patterns(ref, cur)
    expected = (
        "The current synthetic pattern marker is different from the synthetic reference "
        "pattern marker. This is synthetic demonstration data only."
    )
    assert annotation.explanation == expected


# ---------------------------------------------------------------------------
# Comparison rule — failure paths (14)
# ---------------------------------------------------------------------------

def test_compare_raises_on_identical_pattern_markers():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_readings = [
        PatternReading(marker=PatternMarker.pattern_alpha, description="demo")
        for _ in cur.readings
    ]
    bad_cur = cur.model_copy(update={
        "pattern_marker": PatternMarker.pattern_alpha,
        "readings": bad_readings,
    })
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(ref, bad_cur)


def test_compare_raises_on_empty_reference_readings():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_ref = ref.model_copy(update={"readings": []})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(bad_ref, cur)


def test_compare_raises_on_empty_current_readings():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_cur = cur.model_copy(update={"readings": []})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(ref, bad_cur)


def test_compare_raises_on_wrong_reference_event_type():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_ref = ref.model_copy(update={"event_type": "wrong_type"})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(bad_ref, cur)


def test_compare_raises_on_wrong_current_event_type():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_cur = cur.model_copy(update={"event_type": "wrong_type"})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(ref, bad_cur)


def test_compare_raises_on_wrong_reference_data_mode():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_ref = ref.model_copy(update={"data_mode": "real_data"})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(bad_ref, cur)


def test_compare_raises_on_wrong_current_data_mode():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_cur = cur.model_copy(update={"data_mode": "real_data"})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(ref, bad_cur)


def test_compare_raises_when_reference_reading_marker_mismatches_declared():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_readings = [
        r.model_copy(update={"marker": PatternMarker.pattern_beta})
        for r in ref.readings
    ]
    bad_ref = ref.model_copy(update={"readings": bad_readings})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(bad_ref, cur)


def test_compare_raises_when_current_reading_marker_mismatches_declared():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_readings = [
        r.model_copy(update={"marker": PatternMarker.pattern_alpha})
        for r in cur.readings
    ]
    bad_cur = cur.model_copy(update={"readings": bad_readings})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(ref, bad_cur)


def test_compare_raises_when_reference_and_current_have_same_event_id():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_cur = cur.model_copy(update={"event_id": ref.event_id})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(ref, bad_cur)


def test_compare_raises_when_reference_role_is_not_reference():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_ref = ref.model_copy(update={"event_role": SyntheticPatternEventRole.current})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(bad_ref, cur)


def test_compare_raises_when_current_role_is_not_current():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_cur = cur.model_copy(update={"event_role": SyntheticPatternEventRole.reference})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(ref, bad_cur)


def test_compare_raises_when_reference_consistency_label_is_not_consistent():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_ref = ref.model_copy(update={"consistency_label": "not_consistent"})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(bad_ref, cur)


def test_compare_raises_when_current_consistency_label_is_not_consistent():
    ref = generate_reference_event()
    cur = generate_current_event()
    bad_cur = cur.model_copy(update={"consistency_label": "not_consistent"})
    with pytest.raises(PatternComparisonError):
        compare_synthetic_patterns(ref, bad_cur)


# ---------------------------------------------------------------------------
# Safety (1)
# ---------------------------------------------------------------------------

def test_comparison_rules_generated_text_contains_no_prohibited_language():
    ref = generate_reference_event()
    cur = generate_current_event()
    annotation = compare_synthetic_patterns(ref, cur)
    combined = " ".join([
        ref.context_note,
        cur.context_note,
        *[r.description for r in ref.readings],
        *[r.description for r in cur.readings],
        annotation.explanation,
    ]).lower()
    for term in _PROHIBITED:
        assert term not in combined, (
            f"Prohibited term '{term}' found in generated comparison content"
        )
