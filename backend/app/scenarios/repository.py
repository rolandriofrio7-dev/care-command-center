from typing import Optional

from app.scenarios.models import ScenarioSession

_sessions: dict[str, ScenarioSession] = {}


def create_session(session: ScenarioSession) -> ScenarioSession:
    _sessions[session.session_id] = session
    return session


def get_session(session_id: str) -> Optional[ScenarioSession]:
    return _sessions.get(session_id)


def save_session(session: ScenarioSession) -> ScenarioSession:
    _sessions[session.session_id] = session
    return session


def clear_all_sessions() -> None:
    _sessions.clear()
