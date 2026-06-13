from datetime import UTC, datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException

from app.scenarios.content import UNCERTAIN_SIGNAL_CARE_PLAN_EXCERPT
from app.scenarios.models import (
    AcknowledgeTaskResponse,
    AuditActor,
    AuditEntry,
    AdvanceResponse,
    CarePlanReference,
    CarePlanResponse,
    CaregiverObservationRef,
    ObservationResponse,
    QualityAssessmentResponse,
    RecordObservationRequest,
    ResolveResponse,
    ScenarioSession,
    SessionState,
    Summary,
    SummaryResponse,
    TaskStatus,
)
from app.scenarios.repository import create_session, get_session, save_session
from app.scenarios.rules import (
    assess_signal_quality,
    generate_initial_stable_event,
    generate_later_stable_event,
    generate_placement_check_task,
    generate_uncertain_event,
)

router = APIRouter()

_CARE_PLAN_STATES = {
    SessionState.quality_assessed,
    SessionState.observation_recorded,
    SessionState.task_acknowledged,
    SessionState.later_stable_presented,
    SessionState.resolved,
}

_SUMMARY_STATES = {
    SessionState.later_stable_presented,
    SessionState.resolved,
}


def _require_session(session_id: str) -> ScenarioSession:
    session = get_session(session_id)
    if session is None:
        raise HTTPException(
            status_code=404,
            detail=f"Session {session_id} not found.",
        )
    return session


def _require_state(session: ScenarioSession, *expected: SessionState) -> None:
    if session.state not in expected:
        expected_str = " or ".join(f"'{s.value}'" for s in expected)
        raise HTTPException(
            status_code=409,
            detail=(
                f"Cannot perform this operation from state '{session.state.value}'. "
                f"Expected state: {expected_str}."
            ),
        )


def _append_audit(
    session: ScenarioSession,
    event_type: str,
    actor: AuditActor,
    source: str,
    from_state: SessionState | None,
    to_state: SessionState | None,
) -> None:
    entry = AuditEntry(
        entry_id=str(uuid4()),
        session_id=session.session_id,
        event_type=event_type,
        actor=actor,
        source_description=source,
        from_state=from_state,
        to_state=to_state,
        occurred_at=datetime.now(UTC),
    )
    session.audit_history.append(entry)


def _build_summary(session: ScenarioSession) -> Summary:
    obs = session.observation
    assert obs is not None, "summary requires a recorded observation"
    care_plan = UNCERTAIN_SIGNAL_CARE_PLAN_EXCERPT
    return Summary(
        summary_id=str(uuid4()),
        session_id=session.session_id,
        signal_description=(
            "The simulated sensor showed an inconsistent reading pattern "
            "(event: inconsistent_pattern). Readings returned to a consistent pattern "
            "following the demonstration placement check. "
            "This is synthetic demonstration data only."
        ),
        quality_assessment_summary=(
            "Signal quality was assessed as uncertain in this demonstration. "
            "The simulated reading pattern was inconsistent, possibly indicating "
            "sensor placement interference. This is synthetic demonstration data only."
        ),
        caregiver_observation=CaregiverObservationRef(
            text=obs.observation_text,
            attributed_to="caregiver",
        ),
        care_plan_reference=CarePlanReference(
            excerpt_id=care_plan.excerpt_id,
            version=care_plan.version,
            title=care_plan.title,
            source_label=care_plan.source_label,
        ),
        suggested_discussion_points=[
            "Describe the reading pattern you observed in the simulation",
            "Share the placement observation you documented",
            (
                "Ask whether the discharge care plan instructions for sensor placement "
                "apply to this situation"
            ),
            "Ask what patterns or changes to watch for and document going forward",
        ],
        reminder=(
            "This summary organizes synthetic demonstration information for review. "
            "It can help you keep the signal event, your observation, and the acknowledged task "
            "together if you choose to discuss them with a healthcare professional."
        ),
        data_mode="synthetic_only",
        generated_at=datetime.now(UTC),
    )


@router.post("/scenario-sessions", response_model=ScenarioSession, status_code=201)
def create_scenario_session() -> ScenarioSession:
    now = datetime.now(UTC)
    session_id = str(uuid4())
    initial_event = generate_initial_stable_event()
    session = ScenarioSession(
        session_id=session_id,
        scenario_type="uncertain_signal",
        state=SessionState.initial_stable_presented,
        data_mode="synthetic_only",
        current_signal_event=initial_event,
        created_at=now,
        updated_at=now,
    )
    _append_audit(
        session,
        event_type="session_created",
        actor=AuditActor.system,
        source="scenario_engine",
        from_state=None,
        to_state=SessionState.initial_stable_presented,
    )
    return create_session(session)


@router.get("/scenario-sessions/{session_id}", response_model=ScenarioSession)
def get_scenario_session(session_id: str) -> ScenarioSession:
    return _require_session(session_id)


@router.post("/scenario-sessions/{session_id}/advance", response_model=AdvanceResponse)
def advance_scenario(session_id: str) -> AdvanceResponse:
    session = _require_session(session_id)
    _require_state(
        session,
        SessionState.initial_stable_presented,
        SessionState.task_acknowledged,
    )

    previous_state = session.state

    if session.state == SessionState.initial_stable_presented:
        event = generate_uncertain_event()
        task = generate_placement_check_task(session.session_id)
        session.current_signal_event = event
        session.task = task
        session.state = SessionState.uncertain_presented
        _append_audit(
            session,
            event_type="signal_advanced_to_uncertain",
            actor=AuditActor.caregiver,
            source="caregiver_action",
            from_state=previous_state,
            to_state=SessionState.uncertain_presented,
        )
        response_task = task
    else:
        event = generate_later_stable_event()
        session.current_signal_event = event
        session.state = SessionState.later_stable_presented
        _append_audit(
            session,
            event_type="signal_advanced_to_stable_final",
            actor=AuditActor.caregiver,
            source="caregiver_action",
            from_state=previous_state,
            to_state=SessionState.later_stable_presented,
        )
        response_task = None

    session.updated_at = datetime.now(UTC)
    save_session(session)

    return AdvanceResponse(
        session_id=session.session_id,
        state=session.state,
        previous_state=previous_state,
        data_mode=session.data_mode,
        current_signal_event=event,
        task=response_task,
    )


@router.post(
    "/scenario-sessions/{session_id}/quality-assessment",
    response_model=QualityAssessmentResponse,
)
def run_quality_assessment(session_id: str) -> QualityAssessmentResponse:
    session = _require_session(session_id)
    _require_state(session, SessionState.uncertain_presented)

    previous_state = session.state
    assessment = assess_signal_quality(session.current_signal_event)
    session.quality_assessment = assessment
    session.state = SessionState.quality_assessed
    _append_audit(
        session,
        event_type="signal_quality_assessed",
        actor=AuditActor.system,
        source="deterministic_rule",
        from_state=previous_state,
        to_state=SessionState.quality_assessed,
    )
    session.updated_at = datetime.now(UTC)
    save_session(session)

    return QualityAssessmentResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        quality_assessment=assessment,
    )


@router.get(
    "/scenario-sessions/{session_id}/care-plan",
    response_model=CarePlanResponse,
)
def get_care_plan(session_id: str) -> CarePlanResponse:
    session = _require_session(session_id)
    if session.state not in _CARE_PLAN_STATES:
        available_str = ", ".join(f"'{s.value}'" for s in _CARE_PLAN_STATES)
        raise HTTPException(
            status_code=409,
            detail=(
                f"Care plan is not available from state '{session.state.value}'. "
                f"Available from: {available_str}."
            ),
        )
    return CarePlanResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        care_plan_excerpt=UNCERTAIN_SIGNAL_CARE_PLAN_EXCERPT,
    )


@router.post(
    "/scenario-sessions/{session_id}/observations",
    response_model=ObservationResponse,
    status_code=201,
)
def record_observation(
    session_id: str, body: RecordObservationRequest
) -> ObservationResponse:
    session = _require_session(session_id)
    _require_state(session, SessionState.quality_assessed)

    previous_state = session.state
    now = datetime.now(UTC)
    from app.scenarios.models import Observation

    observation = Observation(
        observation_id=str(uuid4()),
        session_id=session.session_id,
        observation_text=body.observation_text,
        attributed_to="caregiver",
        recorded_at=now,
        data_mode="synthetic_only",
    )
    session.observation = observation
    session.state = SessionState.observation_recorded
    _append_audit(
        session,
        event_type="observation_recorded",
        actor=AuditActor.caregiver,
        source="caregiver_input",
        from_state=previous_state,
        to_state=SessionState.observation_recorded,
    )
    session.updated_at = now
    save_session(session)

    return ObservationResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        observation=observation,
    )


@router.post(
    "/scenario-sessions/{session_id}/tasks/{task_id}/acknowledge",
    response_model=AcknowledgeTaskResponse,
)
def acknowledge_task(session_id: str, task_id: str) -> AcknowledgeTaskResponse:
    session = _require_session(session_id)
    _require_state(session, SessionState.observation_recorded)

    if session.task is None or session.task.task_id != task_id:
        raise HTTPException(
            status_code=404,
            detail=f"Task {task_id} not found in session {session_id}.",
        )
    if session.task.status == TaskStatus.acknowledged:
        raise HTTPException(
            status_code=409,
            detail=f"Task {task_id} has already been acknowledged.",
        )

    previous_state = session.state
    now = datetime.now(UTC)
    session.task = session.task.model_copy(
        update={"status": TaskStatus.acknowledged, "acknowledged_at": now}
    )
    session.state = SessionState.task_acknowledged
    _append_audit(
        session,
        event_type="task_acknowledged",
        actor=AuditActor.caregiver,
        source="caregiver_input",
        from_state=previous_state,
        to_state=SessionState.task_acknowledged,
    )
    session.updated_at = now
    save_session(session)

    return AcknowledgeTaskResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        task=session.task,
    )


@router.get(
    "/scenario-sessions/{session_id}/summary",
    response_model=SummaryResponse,
)
def get_summary(session_id: str) -> SummaryResponse:
    session = _require_session(session_id)
    if session.state not in _SUMMARY_STATES:
        available_str = ", ".join(f"'{s.value}'" for s in _SUMMARY_STATES)
        raise HTTPException(
            status_code=409,
            detail=(
                f"Summary is not available from state '{session.state.value}'. "
                f"Available from: {available_str}."
            ),
        )
    summary = _build_summary(session)
    return SummaryResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        summary=summary,
    )


@router.post(
    "/scenario-sessions/{session_id}/resolve",
    response_model=ResolveResponse,
)
def resolve_session(session_id: str) -> ResolveResponse:
    session = _require_session(session_id)
    _require_state(session, SessionState.later_stable_presented)

    previous_state = session.state
    now = datetime.now(UTC)
    session.state = SessionState.resolved
    _append_audit(
        session,
        event_type="session_resolved",
        actor=AuditActor.caregiver,
        source="caregiver_input",
        from_state=previous_state,
        to_state=SessionState.resolved,
    )
    session.updated_at = now
    save_session(session)

    return ResolveResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        resolved_at=now,
    )
