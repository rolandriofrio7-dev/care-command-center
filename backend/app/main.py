import os
from urllib.parse import urlparse

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.scenarios.comparison_router import router as comparison_router
from app.scenarios.router import router as scenarios_router
from app.scenarios.routine_router import router as routine_router


def _parse_cors_origins(raw_value: str | None) -> list[str]:
    if not raw_value or not raw_value.strip():
        return ["http://localhost:3000"]

    origins: list[str] = []
    seen: set[str] = set()

    for segment in raw_value.split(","):
        origin = segment.strip()
        if not origin:
            continue

        if origin == "*":
            raise ValueError(
                "Invalid CORS origin '*': wildcard is not permitted."
            )

        parsed = urlparse(origin)

        if parsed.scheme not in ("http", "https"):
            raise ValueError(
                f"Invalid CORS origin {origin!r}: scheme must be http or https."
            )
        if not parsed.hostname:
            raise ValueError(
                f"Invalid CORS origin {origin!r}: host is required."
            )
        if parsed.username or parsed.password:
            raise ValueError(
                f"Invalid CORS origin {origin!r}: credentials are not permitted."
            )
        if parsed.path:
            raise ValueError(
                f"Invalid CORS origin {origin!r}: path component is not permitted."
            )
        if parsed.query:
            raise ValueError(
                f"Invalid CORS origin {origin!r}: query component is not permitted."
            )
        if parsed.fragment:
            raise ValueError(
                f"Invalid CORS origin {origin!r}: fragment component is not permitted."
            )

        if origin not in seen:
            seen.add(origin)
            origins.append(origin)

    return origins


_cors_origins = _parse_cors_origins(os.environ.get("CORS_ALLOW_ORIGINS"))

app = FastAPI(
    title="Care Command Center",
    description="Synthetic-data caregiver-clarity platform — non-diagnostic, demonstration use only.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

app.include_router(scenarios_router, prefix="/api/v1", tags=["CCC-2A Scenario"])
app.include_router(routine_router, prefix="/api/v1", tags=["CCC-2B Routine Scenario"])
app.include_router(comparison_router, prefix="/api/v1", tags=["CCC-2C Reference Pattern Comparison"])


class HealthResponse(BaseModel):
    status: str
    system: str
    data_mode: str
    diagnostic: bool
    ai_required: bool
    implemented_phase: str


@app.get("/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        system="care-command-center",
        data_mode="synthetic_only",
        diagnostic=False,
        ai_required=False,
        implemented_phase="CCC-2C",
    )
