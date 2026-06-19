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
    "RoutineEventType",
    "RoutineReadingLabel",
    "RoutineReading",
    "RoutineSnapshotEvent",
    "RoutineConsistencyLabel",
    "RoutineConsistencyAssessment",
    "RoutineConsistencyAssessmentError",
    "RoutineDimensionStatus",
    "RoutineDimension",
    "RoutineSessionState",
    "RoutineScenarioSession",
    "RoutineSummary",
    "RecordObservationRequest",
    "AuditEntry",
    "AuditActor",
    "Observation",
    "CarePlanExcerpt",
    "CaregiverObservationRef",
    "CarePlanReference",
]


class RoutineEventType(str, enum.Enum):
    routine_snapshot = "routine_snapshot"


class RoutineReadingLabel(str, enum.Enum):
    consistent = "consistent"


class RoutineReading(BaseModel):
    label: RoutineReadingLabel
    description: str


class RoutineSnapshotEvent(BaseModel):
    event_id: str
    event_type: RoutineEventType
    sensor_id: str
    data_mode: str
    event_label: str
    context_note: str
    readings: list[RoutineReading]
    generated_at: datetime


class RoutineConsistencyLabel(str, enum.Enum):
    consistent = "consistent"


class RoutineConsistencyAssessment(BaseModel):
    consistency: RoutineConsistencyLabel
    reason: str
    observation_prompt: str
    data_mode: str


class RoutineConsistencyAssessmentError(Exception):
    pass


class RoutineDimensionStatus(str, enum.Enum):
    verified = "verified"
    unverified = "unverified"


class RoutineDimension(BaseModel):
    name: str
    expected_time: str
    threshold_minutes: int
    current_time: str
    status: RoutineDimensionStatus
    data_mode: str


class RoutineSessionState(str, enum.Enum):
    check_initiated = "check_initiated"
    consistency_assessed = "consistency_assessed"
    observation_recorded = "observation_recorded"
    resolved = "resolved"


class RoutineScenarioSession(BaseModel):
    session_id: str
    scenario_type: str
    state: RoutineSessionState
    data_mode: str
    current_event: RoutineSnapshotEvent
    consistency_assessment: Optional[RoutineConsistencyAssessment] = None
    observation: Optional[Observation] = None
    created_at: datetime
    updated_at: datetime
    audit_history: list[AuditEntry] = Field(default_factory=list)


class RoutineSummary(BaseModel):
    summary_id: str
    session_id: str
    routine_signal_record: str
    consistency_assessment: str
    caregiver_observation: CaregiverObservationRef
    care_plan_reference: CarePlanReference
    record_review_points: list[str]
    record_note: str
    data_mode: str
    generated_at: datetime


# --- Response models ---

class CreateRoutineSessionResponse(BaseModel):
    session_id: str
    scenario_type: str
    state: RoutineSessionState
    data_mode: str
    current_event: RoutineSnapshotEvent
    consistency_assessment: Optional[RoutineConsistencyAssessment] = None
    observation: Optional[Observation] = None
    created_at: datetime
    updated_at: datetime
    audit_history: list[AuditEntry] = Field(default_factory=list)


class RoutineConsistencyAssessmentResponse(BaseModel):
    session_id: str
    state: RoutineSessionState
    data_mode: str
    consistency_assessment: RoutineConsistencyAssessment


class RoutineCarePlanResponse(BaseModel):
    session_id: str
    state: RoutineSessionState
    data_mode: str
    care_plan_excerpt: CarePlanExcerpt


class RoutineObservationResponse(BaseModel):
    session_id: str
    state: RoutineSessionState
    data_mode: str
    observation: Observation


class RoutineSummaryResponse(BaseModel):
    session_id: str
    state: RoutineSessionState
    data_mode: str
    summary: RoutineSummary


class RoutineResolveResponse(BaseModel):
    session_id: str
    state: RoutineSessionState
    data_mode: str
    resolved_at: datetime
