import enum
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.scenarios.models import (
    AuditActor,
    AuditEntry,
    CarePlanExcerpt,
    CarePlanReference,
    CaregiverObservationRef,
    Observation,
    RecordObservationRequest,
)

__all__ = [
    "ComparisonSessionState",
    "SyntheticPatternEventRole",
    "SyntheticPatternEventType",
    "PatternMarker",
    "PatternConsistencyLabel",
    "PatternComparisonResult",
    "PatternReading",
    "SyntheticPatternEvent",
    "PatternComparisonAnnotation",
    "PatternComparisonError",
    "ComparisonScenarioSession",
    "ComparisonSummary",
    "RecordObservationRequest",
    "AuditEntry",
    "AuditActor",
    "Observation",
    "CarePlanExcerpt",
    "CaregiverObservationRef",
    "CarePlanReference",
]


class ComparisonSessionState(str, enum.Enum):
    comparison_initiated = "comparison_initiated"
    comparison_recorded = "comparison_recorded"
    observation_recorded = "observation_recorded"
    resolved = "resolved"


class SyntheticPatternEventRole(str, enum.Enum):
    reference = "reference"
    current = "current"


class SyntheticPatternEventType(str, enum.Enum):
    pattern_snapshot = "pattern_snapshot"


class PatternMarker(str, enum.Enum):
    pattern_alpha = "pattern_alpha"
    pattern_beta = "pattern_beta"


class PatternConsistencyLabel(str, enum.Enum):
    consistent = "consistent"


class PatternComparisonResult(str, enum.Enum):
    different_from_reference = "different_from_reference"


class PatternComparisonError(Exception):
    pass


class PatternReading(BaseModel):
    marker: PatternMarker
    description: str


class SyntheticPatternEvent(BaseModel):
    event_id: str
    event_role: SyntheticPatternEventRole
    event_type: SyntheticPatternEventType
    data_mode: str
    pattern_marker: PatternMarker
    consistency_label: PatternConsistencyLabel
    context_note: str
    readings: list[PatternReading]
    generated_at: datetime


class PatternComparisonAnnotation(BaseModel):
    annotation_id: str
    reference_event_id: str
    current_event_id: str
    reference_pattern_marker: PatternMarker
    current_pattern_marker: PatternMarker
    comparison_result: PatternComparisonResult
    explanation: str
    data_mode: str
    generated_at: datetime


class ComparisonScenarioSession(BaseModel):
    session_id: str
    scenario_type: str
    state: ComparisonSessionState
    data_mode: str
    reference_event: SyntheticPatternEvent
    current_event: SyntheticPatternEvent
    comparison_annotation: Optional[PatternComparisonAnnotation] = None
    observation: Optional[Observation] = None
    created_at: datetime
    updated_at: datetime
    audit_history: list[AuditEntry] = Field(default_factory=list)


class ComparisonSummary(BaseModel):
    summary_id: str
    session_id: str
    reference_pattern_record: str
    current_pattern_record: str
    comparison_annotation_record: str
    caregiver_observation: CaregiverObservationRef
    care_plan_reference: CarePlanReference
    record_review_points: list[str]
    record_note: str
    data_mode: str
    generated_at: datetime


# --- Response models ---

class PatternComparisonResponse(BaseModel):
    session_id: str
    state: ComparisonSessionState
    data_mode: str
    comparison_annotation: PatternComparisonAnnotation


class ComparisonCarePlanResponse(BaseModel):
    session_id: str
    state: ComparisonSessionState
    data_mode: str
    care_plan_excerpt: CarePlanExcerpt


class ComparisonObservationResponse(BaseModel):
    session_id: str
    state: ComparisonSessionState
    data_mode: str
    observation: Observation


class ComparisonSummaryResponse(BaseModel):
    session_id: str
    state: ComparisonSessionState
    data_mode: str
    summary: ComparisonSummary


class ComparisonResolveResponse(BaseModel):
    session_id: str
    state: ComparisonSessionState
    data_mode: str
    resolved_at: datetime
