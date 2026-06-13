# Care Command Center — Safety Boundaries

These boundaries apply to every phase of this project and must not be relaxed without explicit documented approval from Roland.

## Synthetic demonstration data only

All telemetry, sensor readings, trend data, and care-plan content in this system is synthetic demonstration data.

No real infant, patient, or caregiver data is collected, stored, processed, or displayed.

Labels such as "SYNTHETIC DATA — FOR DEMONSTRATION ONLY" must be present on all simulated data surfaces.

## Non-diagnostic

This platform does not diagnose medical conditions.

It does not interpret clinical signals, assess severity, or determine whether a baby is in distress.

It provides structured clarity questions and demonstration guidance — not clinical interpretation.

## No real infant or patient information

No real names, dates of birth, patient identifiers, measurement histories, or location data may be stored or transmitted.

Development must never use anonymized real data as a substitute for synthetic data.

## No medical thresholds in the initial system

The initial system must not invent or embed specific numerical thresholds (for example, oxygen saturation levels or heart rate ranges) that might be mistaken for clinical reference values.

If thresholds are introduced in a later phase, they must come from documented, reviewed sources and be clearly labeled as demonstration values.

## No safety, urgency, or treatment determinations

This system must not generate output that implies:
- A baby is safe or unsafe
- A situation is urgent or non-urgent
- A caregiver should or should not seek immediate care
- A treatment action is appropriate

Caregivers must be directed to contact a healthcare professional for all clinical decisions.

## No fabricated clinician identity

No text in this system may be attributed to a named or implied clinician unless:
- A qualified reviewer has participated
- The review is documented
- Permission to use the text is confirmed
- The public claim accurately describes the review

Synthetic care-plan text must be labeled as synthetic and must not imply clinical authorship.

## AI explanation is optional and deferred

AI-generated explanations are not part of the initial system.

When an AI provider is added in a future phase:
- Its output must be clearly labeled as AI-generated
- It must not be presented as clinical advice
- It must not override the deterministic care-plan workflow

## Original source text must remain distinguishable

Synthetic care-plan text and AI-generated text must remain separately identifiable in the data model.

An AI rewrite of a synthetic care-plan excerpt must not replace the original or be presented without the original as context.

## Failure must preserve the deterministic workflow

If an AI provider is unavailable, the scenario must continue to function using the deterministic synthetic care-plan content.

The platform must not become non-functional because an optional AI component fails.

## Public claims require verification

No public statement about this platform's capabilities, data sources, clinical validation, or safety may be made without Roland's explicit review and approval.

Claims that exceed what is verified in the current phase are prohibited.
