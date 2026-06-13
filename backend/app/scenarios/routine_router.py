from datetime import UTC, datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException

from app.scenarios.routine_content import ROUTINE_CHECK_CARE_PLAN_EXCERPT
from app.scenarios.routine_models import (
    AuditActor,
    AuditEntry,
    CarePlanReference,
    CaregiverObservationRef,
    Observation,
    RecordObservationRequest,
    RoutineCarePlanResponse,
    RoutineConsistencyAssessmentError,
    RoutineConsistencyAssessmentResponse,
    RoutineObservationResponse,
    RoutineResolveResponse,
    RoutineScenarioSession,
    RoutineSessionState,
    RoutineSummary,
    RoutineSummaryResponse,
)
from app.scenarios.routine_repository import (
    create_routine_session,
    get_routine_session,
    save_routine_session,
)
from app.scenarios.routine_rules import (
    assess_routine_consistency,
    generate_routine_snapshot_event,
)

router = APIRouter()

_CARE_PLAN_STATES = {
    RoutineSessionState.consistency_assessed,
    RoutineSessionState.observation_recorded,
    RoutineSessionState.resolved,
}

_SUMMARY_STATES = {
    RoutineSessionState.observation_recorded,
    RoutineSessionState.resolved,
}


def _require_routine_session(session_id: str) -> RoutineScenarioSession:
    session = get_routine_session(session_id)
    if session is None:
        raise HTTPException(
            status_code=404,
            detail=f"Routine session {session_id} not found.",
        )
    return session


def _require_routine_state(session: RoutineScenarioSession, *expected: RoutineSessionState) -> None:
    if session.state not in expected:
        expected_str = " or ".join(f"'{s.value}'" for s in expected)
        raise HTTPException(
            status_code=409,
            detail=(
                f"Cannot perform this operation from state '{session.state.value}'. "
                f"Expected state: {expected_str}."
            ),
        )


def _append_routine_audit(
    session: RoutineScenarioSession,
    event_type: str,
    actor: AuditActor,
    source: str,
    from_state: RoutineSessionState | None,
    to_state: RoutineSessionState | None,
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


def _build_routine_summary(session: RoutineScenarioSession) -> RoutineSummary:
    obs = session.observation
    assert obs is not None, "summary requires a recorded observation"
    care_plan = ROUTINE_CHECK_CARE_PLAN_EXCERPT
    return RoutineSummary(
        summary_id=str(uuid4()),
        session_id=session.session_id,
        routine_signal_record=(
            "A synthetic routine snapshot was recorded with a consistent pattern "
            "across the demonstration readings."
        ),
        consistency_assessment=(
            "The deterministic rule found that every provided synthetic reading "
            "used the approved consistent-pattern label."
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
        record_review_points=[
            "Approximate time and duration are available in the routine record.",
            "Synthetic monitoring context is attached.",
            "The caregiver observation is preserved verbatim and attributed to the caregiver.",
            "The synthetic care-plan reference is attached.",
        ],
        record_note=(
            "This summary organizes synthetic demonstration information for the caregiver's records."
        ),
        data_mode="synthetic_only",
        generated_at=datetime.now(UTC),
    )


@router.post("/routine-sessions", response_model=RoutineScenarioSession, status_code=201)
def create_routine_session_endpoint() -> RoutineScenarioSession:
    now = datetime.now(UTC)
    session_id = str(uuid4())
    event = generate_routine_snapshot_event()
    session = RoutineScenarioSession(
        session_id=session_id,
        scenario_type="routine_signal_documentation",
        state=RoutineSessionState.check_initiated,
        data_mode="synthetic_only",
        current_event=event,
        created_at=now,
        updated_at=now,
    )
    _append_routine_audit(
        session,
        event_type="routine_session_created",
        actor=AuditActor.system,
        source="scenario_engine",
        from_state=None,
        to_state=RoutineSessionState.check_initiated,
    )
    return create_routine_session(session)


@router.get("/routine-sessions/{session_id}", response_model=RoutineScenarioSession)
def get_routine_session_endpoint(session_id: str) -> RoutineScenarioSession:
    return _require_routine_session(session_id)


@router.post(
    "/routine-sessions/{session_id}/consistency-assessment",
    response_model=RoutineConsistencyAssessmentResponse,
)
def run_consistency_assessment(session_id: str) -> RoutineConsistencyAssessmentResponse:
    session = _require_routine_session(session_id)
    _require_routine_state(session, RoutineSessionState.check_initiated)

    previous_state = session.state
    try:
        assessment = assess_routine_consistency(session.current_event)
    except RoutineConsistencyAssessmentError:
        raise HTTPException(
            status_code=409,
            detail=(
                "Routine consistency assessment could not be completed "
                "for this synthetic demonstration event."
            ),
        )

    session.consistency_assessment = assessment
    session.state = RoutineSessionState.consistency_assessed
    _append_routine_audit(
        session,
        event_type="signal_consistency_assessed",
        actor=AuditActor.system,
        source="deterministic_rule",
        from_state=previous_state,
        to_state=RoutineSessionState.consistency_assessed,
    )
    session.updated_at = datetime.now(UTC)
    save_routine_session(session)

    return RoutineConsistencyAssessmentResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        consistency_assessment=assessment,
    )


@router.get(
    "/routine-sessions/{session_id}/care-plan",
    response_model=RoutineCarePlanResponse,
)
def get_routine_care_plan(session_id: str) -> RoutineCarePlanResponse:
    session = _require_routine_session(session_id)
    if session.state not in _CARE_PLAN_STATES:
        available_str = ", ".join(f"'{s.value}'" for s in _CARE_PLAN_STATES)
        raise HTTPException(
            status_code=409,
            detail=(
                f"Care plan is not available from state '{session.state.value}'. "
                f"Available from: {available_str}."
            ),
        )
    return RoutineCarePlanResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        care_plan_excerpt=ROUTINE_CHECK_CARE_PLAN_EXCERPT,
    )


@router.post(
    "/routine-sessions/{session_id}/observations",
    response_model=RoutineObservationResponse,
    status_code=201,
)
def record_routine_observation(
    session_id: str, body: RecordObservationRequest
) -> RoutineObservationResponse:
    session = _require_routine_session(session_id)
    _require_routine_state(session, RoutineSessionState.consistency_assessed)

    previous_state = session.state
    now = datetime.now(UTC)
    observation = Observation(
        observation_id=str(uuid4()),
        session_id=session.session_id,
        observation_text=body.observation_text,
        attributed_to="caregiver",
        recorded_at=now,
        data_mode="synthetic_only",
    )
    session.observation = observation
    session.state = RoutineSessionState.observation_recorded
    _append_routine_audit(
        session,
        event_type="observation_recorded",
        actor=AuditActor.caregiver,
        source="caregiver_input",
        from_state=previous_state,
        to_state=RoutineSessionState.observation_recorded,
    )
    session.updated_at = now
    save_routine_session(session)

    return RoutineObservationResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        observation=observation,
    )


@router.get(
    "/routine-sessions/{session_id}/summary",
    response_model=RoutineSummaryResponse,
)
def get_routine_summary(session_id: str) -> RoutineSummaryResponse:
    session = _require_routine_session(session_id)
    if session.state not in _SUMMARY_STATES:
        available_str = ", ".join(f"'{s.value}'" for s in _SUMMARY_STATES)
        raise HTTPException(
            status_code=409,
            detail=(
                f"Summary is not available from state '{session.state.value}'. "
                f"Available from: {available_str}."
            ),
        )
    summary = _build_routine_summary(session)
    return RoutineSummaryResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        summary=summary,
    )


@router.post(
    "/routine-sessions/{session_id}/resolve",
    response_model=RoutineResolveResponse,
)
def resolve_routine_session(session_id: str) -> RoutineResolveResponse:
    session = _require_routine_session(session_id)
    _require_routine_state(session, RoutineSessionState.observation_recorded)

    previous_state = session.state
    now = datetime.now(UTC)
    session.state = RoutineSessionState.resolved
    _append_routine_audit(
        session,
        event_type="routine_session_resolved",
        actor=AuditActor.caregiver,
        source="caregiver_action",
        from_state=previous_state,
        to_state=RoutineSessionState.resolved,
    )
    session.updated_at = now
    save_routine_session(session)

    return RoutineResolveResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        resolved_at=now,
    )
