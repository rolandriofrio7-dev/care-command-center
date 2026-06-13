from datetime import UTC, datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException

from app.scenarios.comparison_content import COMPARISON_CARE_PLAN_EXCERPT
from app.scenarios.comparison_models import (
    AuditActor,
    AuditEntry,
    CarePlanReference,
    CaregiverObservationRef,
    ComparisonCarePlanResponse,
    ComparisonObservationResponse,
    ComparisonResolveResponse,
    ComparisonScenarioSession,
    ComparisonSessionState,
    ComparisonSummary,
    ComparisonSummaryResponse,
    Observation,
    PatternComparisonError,
    PatternComparisonResponse,
    RecordObservationRequest,
)
from app.scenarios.comparison_repository import (
    create_comparison_session,
    get_comparison_session,
    save_comparison_session,
)
from app.scenarios.comparison_rules import (
    compare_synthetic_patterns,
    generate_current_event,
    generate_reference_event,
)

router = APIRouter()

_CARE_PLAN_STATES = {
    ComparisonSessionState.comparison_recorded,
    ComparisonSessionState.observation_recorded,
    ComparisonSessionState.resolved,
}

_SUMMARY_STATES = {
    ComparisonSessionState.observation_recorded,
    ComparisonSessionState.resolved,
}


def _require_comparison_session(session_id: str) -> ComparisonScenarioSession:
    session = get_comparison_session(session_id)
    if session is None:
        raise HTTPException(
            status_code=404,
            detail=f"Comparison session {session_id} not found.",
        )
    return session


def _require_comparison_state(
    session: ComparisonScenarioSession, *expected: ComparisonSessionState
) -> None:
    if session.state not in expected:
        expected_str = " or ".join(f"'{s.value}'" for s in expected)
        raise HTTPException(
            status_code=409,
            detail=(
                f"Cannot perform this operation from state '{session.state.value}'. "
                f"Expected state: {expected_str}."
            ),
        )


def _append_comparison_audit(
    session: ComparisonScenarioSession,
    event_type: str,
    actor: AuditActor,
    source: str,
    from_state: ComparisonSessionState | None,
    to_state: ComparisonSessionState | None,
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


def _build_comparison_summary(session: ComparisonScenarioSession) -> ComparisonSummary:
    obs = session.observation
    assert obs is not None, "summary requires a recorded observation"
    care_plan = COMPARISON_CARE_PLAN_EXCERPT
    return ComparisonSummary(
        summary_id=str(uuid4()),
        session_id=session.session_id,
        reference_pattern_record=(
            "A synthetic reference record was documented with pattern marker pattern_alpha "
            "across all demonstration readings."
        ),
        current_pattern_record=(
            "A synthetic current record was documented with pattern marker pattern_beta "
            "across all demonstration readings."
        ),
        comparison_annotation_record=(
            "The deterministic rule found that the current synthetic pattern marker is "
            "different from the synthetic reference pattern marker."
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
            "The synthetic reference record and current record are each preserved "
            "with their pattern markers.",
            "The comparison result documents only that the two synthetic pattern markers differ.",
            "The caregiver observation is preserved verbatim and attributed to the caregiver.",
            "The synthetic care-plan reference is attached.",
        ],
        record_note=(
            "This summary organizes synthetic demonstration information for the caregiver's records."
        ),
        data_mode="synthetic_only",
        generated_at=datetime.now(UTC),
    )


@router.post(
    "/comparison-sessions",
    response_model=ComparisonScenarioSession,
    status_code=201,
)
def create_comparison_session_endpoint() -> ComparisonScenarioSession:
    now = datetime.now(UTC)
    session_id = str(uuid4())
    reference_event = generate_reference_event()
    current_event = generate_current_event()
    session = ComparisonScenarioSession(
        session_id=session_id,
        scenario_type="reference_pattern_comparison",
        state=ComparisonSessionState.comparison_initiated,
        data_mode="synthetic_only",
        reference_event=reference_event,
        current_event=current_event,
        created_at=now,
        updated_at=now,
    )
    _append_comparison_audit(
        session,
        event_type="comparison_session_created",
        actor=AuditActor.system,
        source="scenario_engine",
        from_state=None,
        to_state=ComparisonSessionState.comparison_initiated,
    )
    return create_comparison_session(session)


@router.get(
    "/comparison-sessions/{session_id}",
    response_model=ComparisonScenarioSession,
)
def get_comparison_session_endpoint(session_id: str) -> ComparisonScenarioSession:
    return _require_comparison_session(session_id)


@router.post(
    "/comparison-sessions/{session_id}/pattern-comparison",
    response_model=PatternComparisonResponse,
)
def run_pattern_comparison(session_id: str) -> PatternComparisonResponse:
    session = _require_comparison_session(session_id)
    _require_comparison_state(session, ComparisonSessionState.comparison_initiated)

    previous_state = session.state
    try:
        annotation = compare_synthetic_patterns(session.reference_event, session.current_event)
    except PatternComparisonError:
        raise HTTPException(
            status_code=409,
            detail=(
                "Pattern comparison could not be completed "
                "for this synthetic demonstration event."
            ),
        )

    session.comparison_annotation = annotation
    session.state = ComparisonSessionState.comparison_recorded
    _append_comparison_audit(
        session,
        event_type="pattern_comparison_recorded",
        actor=AuditActor.system,
        source="deterministic_rule",
        from_state=previous_state,
        to_state=ComparisonSessionState.comparison_recorded,
    )
    session.updated_at = datetime.now(UTC)
    save_comparison_session(session)

    return PatternComparisonResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        comparison_annotation=annotation,
    )


@router.get(
    "/comparison-sessions/{session_id}/care-plan",
    response_model=ComparisonCarePlanResponse,
)
def get_comparison_care_plan(session_id: str) -> ComparisonCarePlanResponse:
    session = _require_comparison_session(session_id)
    if session.state not in _CARE_PLAN_STATES:
        available_str = ", ".join(f"'{s.value}'" for s in _CARE_PLAN_STATES)
        raise HTTPException(
            status_code=409,
            detail=(
                f"Care plan is not available from state '{session.state.value}'. "
                f"Available from: {available_str}."
            ),
        )
    return ComparisonCarePlanResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        care_plan_excerpt=COMPARISON_CARE_PLAN_EXCERPT,
    )


@router.post(
    "/comparison-sessions/{session_id}/observations",
    response_model=ComparisonObservationResponse,
    status_code=201,
)
def record_comparison_observation(
    session_id: str, body: RecordObservationRequest
) -> ComparisonObservationResponse:
    session = _require_comparison_session(session_id)
    _require_comparison_state(session, ComparisonSessionState.comparison_recorded)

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
    session.state = ComparisonSessionState.observation_recorded
    _append_comparison_audit(
        session,
        event_type="observation_recorded",
        actor=AuditActor.caregiver,
        source="caregiver_input",
        from_state=previous_state,
        to_state=ComparisonSessionState.observation_recorded,
    )
    session.updated_at = now
    save_comparison_session(session)

    return ComparisonObservationResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        observation=observation,
    )


@router.get(
    "/comparison-sessions/{session_id}/summary",
    response_model=ComparisonSummaryResponse,
)
def get_comparison_summary(session_id: str) -> ComparisonSummaryResponse:
    session = _require_comparison_session(session_id)
    if session.state not in _SUMMARY_STATES:
        available_str = ", ".join(f"'{s.value}'" for s in _SUMMARY_STATES)
        raise HTTPException(
            status_code=409,
            detail=(
                f"Summary is not available from state '{session.state.value}'. "
                f"Available from: {available_str}."
            ),
        )
    summary = _build_comparison_summary(session)
    return ComparisonSummaryResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        summary=summary,
    )


@router.post(
    "/comparison-sessions/{session_id}/resolve",
    response_model=ComparisonResolveResponse,
)
def resolve_comparison_session(session_id: str) -> ComparisonResolveResponse:
    session = _require_comparison_session(session_id)
    _require_comparison_state(session, ComparisonSessionState.observation_recorded)

    previous_state = session.state
    now = datetime.now(UTC)
    session.state = ComparisonSessionState.resolved
    _append_comparison_audit(
        session,
        event_type="comparison_session_resolved",
        actor=AuditActor.caregiver,
        source="caregiver_action",
        from_state=previous_state,
        to_state=ComparisonSessionState.resolved,
    )
    session.updated_at = now
    save_comparison_session(session)

    return ComparisonResolveResponse(
        session_id=session.session_id,
        state=session.state,
        data_mode=session.data_mode,
        resolved_at=now,
    )
