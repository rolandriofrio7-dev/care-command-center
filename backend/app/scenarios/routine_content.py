from app.scenarios.models import CarePlanExcerpt

ROUTINE_CHECK_CARE_PLAN_EXCERPT = CarePlanExcerpt(
    excerpt_id="DEMO-CP-ROUTINE-001",
    version="1.0",
    title="Routine Documentation Format",
    source_label="SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED",
    relevant_to="routine_signal_documentation",
    data_mode="synthetic_only",
    content=(
        "SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED\n\n"
        "Section: Routine Documentation Format\n\n"
        "This excerpt demonstrates one way to organize a synthetic routine monitoring record. "
        "It is development content and not a real discharge care plan.\n\n"
        "For this demonstration, the record may include the approximate time and duration, "
        "the synthetic monitoring context, the caregiver's observation in their own words, "
        "and any changes in activity or environment the caregiver chooses to preserve.\n\n"
        "This text is provided only for development and illustration."
    ),
)
