from typing import Optional

from app.scenarios.routine_models import RoutineScenarioSession

_routine_sessions: dict[str, RoutineScenarioSession] = {}


def create_routine_session(session: RoutineScenarioSession) -> RoutineScenarioSession:
    _routine_sessions[session.session_id] = session
    return session


def get_routine_session(session_id: str) -> Optional[RoutineScenarioSession]:
    return _routine_sessions.get(session_id)


def save_routine_session(session: RoutineScenarioSession) -> RoutineScenarioSession:
    _routine_sessions[session.session_id] = session
    return session


def clear_all_routine_sessions() -> None:
    _routine_sessions.clear()
