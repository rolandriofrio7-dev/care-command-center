from app.scenarios.models import SignalEventType
from app.scenarios.rules import (
    assess_signal_quality,
    generate_initial_stable_event,
    generate_later_stable_event,
    generate_uncertain_event,
)

_PROHIBITED = [
    "diagnos",
    "urgent",
    "emergency",
    "critical",
    "treatment",
    "prescribe",
    "medication",
    "normal",
    "abnormal",
]


def test_initial_signal_event_has_stable_type():
    event = generate_initial_stable_event()
    assert event.event_type == SignalEventType.initial_stable


def test_initial_signal_event_has_synthetic_data_mode():
    event = generate_initial_stable_event()
    assert event.data_mode == "synthetic_only"


def test_uncertain_event_has_uncertain_type():
    event = generate_uncertain_event()
    assert event.event_type == SignalEventType.uncertain


def test_uncertain_event_has_placement_context_note():
    event = generate_uncertain_event()
    assert event.context_note
    note_lower = event.context_note.lower()
    assert "placement" in note_lower or "movement" in note_lower


def test_stable_final_event_has_later_stable_type():
    event = generate_later_stable_event()
    assert event.event_type == SignalEventType.later_stable


def test_quality_assessment_of_uncertain_event_returns_uncertain():
    event = generate_uncertain_event()
    assessment = assess_signal_quality(event)
    assert assessment.quality.value == "uncertain"


def test_quality_assessment_reason_references_synthetic_data():
    event = generate_uncertain_event()
    assessment = assess_signal_quality(event)
    assert "synthetic demonstration data only" in assessment.reason


def test_quality_assessment_contains_no_medical_interpretation():
    event = generate_uncertain_event()
    assessment = assess_signal_quality(event)
    combined = (assessment.reason + " " + assessment.observation_prompt).lower()
    for word in _PROHIBITED:
        assert word not in combined, f"Prohibited term '{word}' found in quality assessment output"
