from fastapi import FastAPI
from pydantic import BaseModel

from app.scenarios.comparison_router import router as comparison_router
from app.scenarios.router import router as scenarios_router
from app.scenarios.routine_router import router as routine_router

app = FastAPI(
    title="Care Command Center",
    description="Synthetic-data caregiver-clarity platform — non-diagnostic, demonstration use only.",
    version="0.1.0",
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
