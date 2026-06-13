from app.scenarios.models import CarePlanExcerpt

UNCERTAIN_SIGNAL_CARE_PLAN_EXCERPT = CarePlanExcerpt(
    excerpt_id="DEMO-CP-PLACEMENT-001",
    version="1.0",
    title="Sensor Placement Guidance",
    source_label="SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED",
    relevant_to="inconsistent_signal_pattern",
    data_mode="synthetic_only",
    content=(
        "SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED\n\n"
        "Section: Sensor Placement Guidance (Synthetic Demonstration)\n\n"
        "This excerpt is part of a synthetic demonstration care plan created for the "
        "Care Command Center development platform. It does not represent real clinical "
        "guidance, medical advice, or a real discharge care plan.\n\n"
        "When a monitoring sensor shows a reading pattern that differs from its usual "
        "baseline, sensor placement is one possible factor to consider and document. "
        "In this demonstration scenario, the following steps may be useful to practice:\n\n"
        "  - Check whether the sensor is positioned as your discharge paperwork describes.\n"
        "  - Note whether clothing, movement, swaddling, or other factors may have "
        "affected sensor contact.\n"
        "  - Document what you observe, including the approximate time and what "
        "position the baby was in.\n"
        "  - If you have questions about the monitoring setup, contact your healthcare team.\n\n"
        "This demonstration text is provided for development and illustration purposes only. "
        "It is not a substitute for the actual discharge care plan or professional medical advice.\n\n"
        "[SYNTHETIC DEMONSTRATION CONTENT — FOR DEVELOPMENT AND ILLUSTRATION PURPOSES ONLY. "
        "NOT CLINICIAN-AUTHORED. NOT A SUBSTITUTE FOR PROFESSIONAL MEDICAL ADVICE.]"
    ),
)
