import enum
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, field_validator


class SessionState(str, enum.Enum):
    initial_stable_presented = "initial_stable_presented"
    uncertain_presented = "uncertain_presented"
    quality_assessed = "quality_assessed"
    observation_recorded = "observation_recorded"
    task_acknowledged = "task_acknowledged"
    later_stable_presented = "later_stable_presented"
    resolved = "resolved"


class SignalEventType(str, enum.Enum):
    initial_stable = "initial_stable"
    uncertain = "uncertain"
    later_stable = "later_stable"


class SignalQualityLabel(str, enum.Enum):
    stable = "stable"
    inconsistent = "inconsistent"
    uncertain = "uncertain"


class QualityLabel(str, enum.Enum):
    uncertain = "uncertain"
    consistent = "consistent"


class TaskStatus(str, enum.Enum):
    pending = "pending"
    acknowledged = "acknowledged"


class AuditActor(str, enum.Enum):
    system = "system"
    caregiver = "caregiver"


class Reading(BaseModel):
    label: SignalQualityLabel
    description: str


class SyntheticSignalEvent(BaseModel):
    event_id: str
    event_type: SignalEventType
    sensor_id: str
    data_mode: str
    event_label: str
    context_note: str
    readings: list[Reading]
    generated_at: datetime


class QualityAssessment(BaseModel):
    quality: QualityLabel
    reason: str
    observation_prompt: str
    data_mode: str


class Task(BaseModel):
    task_id: str
    session_id: str
    task_type: str
    prompt: str
    status: TaskStatus
    data_mode: str
    created_at: datetime
    acknowledged_at: Optional[datetime] = None


class Observation(BaseModel):
    observation_id: str
    session_id: str
    observation_text: str
    attributed_to: str
    recorded_at: datetime
    data_mode: str


class AuditEntry(BaseModel):
    entry_id: str
    session_id: str
    event_type: str
    actor: AuditActor
    source_description: str
    from_state: Optional[SessionState] = None
    to_state: Optional[SessionState] = None
    occurred_at: datetime


class CarePlanExcerpt(BaseModel):
    excerpt_id: str
    version: str
    title: str
    content: str
    source_label: str
    relevant_to: str
    data_mode: str


class CaregiverObservationRef(BaseModel):
    text: str
    attributed_to: str


class CarePlanReference(BaseModel):
    excerpt_id: str
    version: str
    title: str
    source_label: str


class Summary(BaseModel):
    summary_id: str
    session_id: str
    signal_description: str
    quality_assessment_summary: str
    caregiver_observation: CaregiverObservationRef
    care_plan_reference: CarePlanReference
    suggested_discussion_points: list[str]
    reminder: str
    data_mode: str
    generated_at: datetime


class ScenarioSession(BaseModel):
    session_id: str
    scenario_type: str
    state: SessionState
    data_mode: str
    current_signal_event: SyntheticSignalEvent
    quality_assessment: Optional[QualityAssessment] = None
    task: Optional[Task] = None
    observation: Optional[Observation] = None
    created_at: datetime
    updated_at: datetime
    audit_history: list[AuditEntry] = Field(default_factory=list)


# --- Request models ---

class RecordObservationRequest(BaseModel):
    observation_text: str

    @field_validator("observation_text")
    @classmethod
    def validate_observation_text(cls, v: str) -> str:
        trimmed = v.strip()
        if not trimmed:
            raise ValueError("Observation text must not be empty or whitespace only.")
        if len(trimmed) > 1000:
            raise ValueError("Observation text must not exceed 1000 characters after trimming.")
        return trimmed


# --- Response models ---

class AdvanceResponse(BaseModel):
    session_id: str
    state: SessionState
    previous_state: SessionState
    data_mode: str
    current_signal_event: SyntheticSignalEvent
    task: Optional[Task] = None


class QualityAssessmentResponse(BaseModel):
    session_id: str
    state: SessionState
    data_mode: str
    quality_assessment: QualityAssessment


class CarePlanResponse(BaseModel):
    session_id: str
    state: SessionState
    data_mode: str
    care_plan_excerpt: CarePlanExcerpt


class ObservationResponse(BaseModel):
    session_id: str
    state: SessionState
    data_mode: str
    observation: Observation


class AcknowledgeTaskResponse(BaseModel):
    session_id: str
    state: SessionState
    data_mode: str
    task: Task


class SummaryResponse(BaseModel):
    session_id: str
    state: SessionState
    data_mode: str
    summary: Summary


class ResolveResponse(BaseModel):
    session_id: str
    state: SessionState
    data_mode: str
    resolved_at: datetime
