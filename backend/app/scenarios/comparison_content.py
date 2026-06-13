from app.scenarios.models import CarePlanExcerpt

COMPARISON_CARE_PLAN_EXCERPT = CarePlanExcerpt(
    excerpt_id="DEMO-CP-COMPARISON-001",
    version="1.0",
    title="Pattern Comparison Record Format",
    source_label="SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED",
    relevant_to="reference_pattern_comparison",
    data_mode="synthetic_only",
    content=(
        "SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED\n\n"
        "Section: Synthetic Pattern Comparison Record Format\n\n"
        "This excerpt demonstrates one way to organize two synthetic pattern records "
        "side by side. It is development content and not a real discharge care plan.\n\n"
        "For this demonstration, the record includes the synthetic marker assigned to "
        "each record, the time each record was generated, the comparison annotation, "
        "and the caregiver's observation in their own words.\n\n"
        "The comparison annotation records only that the two synthetic markers differ. "
        "It does not explain why they differ or assign meaning to the difference.\n\n"
        "This text is provided only for development and illustration."
    ),
)
