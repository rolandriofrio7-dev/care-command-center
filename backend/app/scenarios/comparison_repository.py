from typing import Optional

from app.scenarios.comparison_models import ComparisonScenarioSession

_comparison_sessions: dict[str, ComparisonScenarioSession] = {}


def create_comparison_session(session: ComparisonScenarioSession) -> ComparisonScenarioSession:
    _comparison_sessions[session.session_id] = session
    return session


def get_comparison_session(session_id: str) -> Optional[ComparisonScenarioSession]:
    return _comparison_sessions.get(session_id)


def save_comparison_session(session: ComparisonScenarioSession) -> ComparisonScenarioSession:
    _comparison_sessions[session.session_id] = session
    return session


def clear_all_comparison_sessions() -> None:
    _comparison_sessions.clear()
