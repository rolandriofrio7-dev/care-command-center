import { describe, it, expect } from "vitest";
import {
  validateRoutineSession,
  validateRoutineCarePlanResponse,
  validateRoutineSummaryResponse,
  MalformedRoutineResponseError,
} from "../lib/routine-validator";

// --- Shared fixture fragments ---

const VALID_READING = { label: "consistent", description: "Baseline pattern." };

const VALID_EVENT = {
  event_id: "ev000001-0000-0000-0000-000000000001",
  event_type: "routine_snapshot",
  sensor_id: "DEMO-SENSOR-A1",
  data_mode: "synthetic_only",
  event_label: "consistent_pattern",
  context_note: "Synthetic routine demonstration snapshot.",
  readings: [VALID_READING],
  generated_at: "2024-01-01T12:00:00Z",
};

const VALID_AUDIT_ENTRY = {
  entry_id: "ae000001-0000-0000-0000-000000000001",
  session_id: "00000000-0000-0000-0000-000000000001",
  event_type: "routine_session_created",
  actor: "system",
  source_description: "scenario_engine",
  from_state: null,
  to_state: "check_initiated",
  occurred_at: "2024-01-01T12:00:00Z",
};

const VALID_SESSION = {
  session_id: "00000000-0000-0000-0000-000000000001",
  scenario_type: "routine_signal_documentation",
  state: "check_initiated",
  data_mode: "synthetic_only",
  current_event: VALID_EVENT,
  consistency_assessment: null,
  observation: null,
  created_at: "2024-01-01T12:00:00Z",
  updated_at: "2024-01-01T12:00:00Z",
  audit_history: [VALID_AUDIT_ENTRY],
};

const VALID_CONSISTENCY_ASSESSMENT = {
  consistency: "consistent",
  reason: "Every synthetic reading used the approved pattern label.",
  observation_prompt: "Add a caregiver observation to continue.",
  data_mode: "synthetic_only",
};

const VALID_OBSERVATION = {
  observation_id: "ob000001-0000-0000-0000-000000000001",
  session_id: "00000000-0000-0000-0000-000000000001",
  observation_text: "Caregiver noted stable pattern.",
  attributed_to: "caregiver",
  recorded_at: "2024-01-01T12:05:00Z",
  data_mode: "synthetic_only",
};

const VALID_CARE_PLAN_EXCERPT = {
  excerpt_id: "DEMO-CP-ROUTINE-001",
  version: "DEMO-V1",
  title: "Routine Monitoring — Demonstration Excerpt",
  content: "This is synthetic demonstration care-plan content.",
  source_label: "SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED",
  relevant_to: "routine_signal_documentation",
  data_mode: "synthetic_only",
};

const VALID_CARE_PLAN_RESPONSE = {
  session_id: "00000000-0000-0000-0000-000000000001",
  state: "consistency_assessed",
  data_mode: "synthetic_only",
  care_plan_excerpt: VALID_CARE_PLAN_EXCERPT,
};

const VALID_CAREGIVER_OBS_REF = {
  text: "Caregiver noted stable pattern.",
  attributed_to: "caregiver",
};

const VALID_CARE_PLAN_REF = {
  excerpt_id: "DEMO-CP-ROUTINE-001",
  version: "DEMO-V1",
  title: "Routine Monitoring — Demonstration Excerpt",
  source_label: "SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED",
};

const VALID_SUMMARY = {
  summary_id: "su000001-0000-0000-0000-000000000001",
  session_id: "00000000-0000-0000-0000-000000000001",
  routine_signal_record: "A synthetic routine snapshot was recorded.",
  consistency_assessment: "Every synthetic reading used the approved consistent-pattern label.",
  caregiver_observation: VALID_CAREGIVER_OBS_REF,
  care_plan_reference: VALID_CARE_PLAN_REF,
  record_review_points: ["Approximate time is in the record.", "Synthetic context is attached."],
  record_note: "This summary organizes synthetic demonstration information.",
  data_mode: "synthetic_only",
  generated_at: "2024-01-01T12:10:00Z",
};

const VALID_SUMMARY_RESPONSE = {
  session_id: "00000000-0000-0000-0000-000000000001",
  state: "observation_recorded",
  data_mode: "synthetic_only",
  summary: VALID_SUMMARY,
};

// --- validateRoutineSession ---

describe("validateRoutineSession", () => {
  it("validates_complete_valid_session_in_check_initiated_state", () => {
    const result = validateRoutineSession(VALID_SESSION);
    expect(result.session_id).toBe(VALID_SESSION.session_id);
    expect(result.state).toBe("check_initiated");
    expect(result.consistency_assessment).toBeNull();
    expect(result.observation).toBeNull();
    expect(result.audit_history).toHaveLength(1);
  });

  it("validates_session_with_consistency_assessment", () => {
    const session = { ...VALID_SESSION, state: "consistency_assessed", consistency_assessment: VALID_CONSISTENCY_ASSESSMENT };
    const result = validateRoutineSession(session);
    expect(result.consistency_assessment?.consistency).toBe("consistent");
    expect(result.consistency_assessment?.reason).toBeTruthy();
  });

  it("validates_session_with_observation", () => {
    const session = {
      ...VALID_SESSION,
      state: "observation_recorded",
      consistency_assessment: VALID_CONSISTENCY_ASSESSMENT,
      observation: VALID_OBSERVATION,
    };
    const result = validateRoutineSession(session);
    expect(result.observation?.observation_text).toBe("Caregiver noted stable pattern.");
    expect(result.observation?.attributed_to).toBe("caregiver");
  });

  it("validates_audit_entry_with_null_from_state", () => {
    const result = validateRoutineSession(VALID_SESSION);
    expect(result.audit_history[0].from_state).toBeNull();
    expect(result.audit_history[0].to_state).toBe("check_initiated");
  });

  it("validates_empty_audit_history_array", () => {
    const session = { ...VALID_SESSION, audit_history: [] };
    const result = validateRoutineSession(session);
    expect(result.audit_history).toHaveLength(0);
  });

  it("rejects_null_input", () => {
    expect(() => validateRoutineSession(null)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_array_input", () => {
    expect(() => validateRoutineSession([VALID_SESSION])).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_non_object_primitive", () => {
    expect(() => validateRoutineSession("session")).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_missing_session_id", () => {
    const { session_id: _, ...rest } = VALID_SESSION;
    expect(() => validateRoutineSession(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_missing_state", () => {
    const { state: _, ...rest } = VALID_SESSION;
    expect(() => validateRoutineSession(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_missing_current_event", () => {
    const { current_event: _, ...rest } = VALID_SESSION;
    expect(() => validateRoutineSession(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_missing_audit_history", () => {
    const { audit_history: _, ...rest } = VALID_SESSION;
    expect(() => validateRoutineSession(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_current_event_without_readings_field", () => {
    const { readings: _, ...eventWithoutReadings } = VALID_EVENT;
    const session = { ...VALID_SESSION, current_event: eventWithoutReadings };
    expect(() => validateRoutineSession(session)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_reading_without_label", () => {
    const { label: _, ...readingWithoutLabel } = VALID_READING;
    const session = { ...VALID_SESSION, current_event: { ...VALID_EVENT, readings: [readingWithoutLabel] } };
    expect(() => validateRoutineSession(session)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_reading_without_description", () => {
    const { description: _, ...readingWithoutDesc } = VALID_READING;
    const session = { ...VALID_SESSION, current_event: { ...VALID_EVENT, readings: [readingWithoutDesc] } };
    expect(() => validateRoutineSession(session)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_audit_entry_without_actor", () => {
    const { actor: _, ...entryWithoutActor } = VALID_AUDIT_ENTRY;
    const session = { ...VALID_SESSION, audit_history: [entryWithoutActor] };
    expect(() => validateRoutineSession(session)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_missing_created_at", () => {
    const { created_at: _, ...rest } = VALID_SESSION;
    expect(() => validateRoutineSession(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_missing_updated_at", () => {
    const { updated_at: _, ...rest } = VALID_SESSION;
    expect(() => validateRoutineSession(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_non_null_consistency_assessment_without_reason", () => {
    const badAssessment = { consistency: "consistent", data_mode: "synthetic_only" };
    const session = { ...VALID_SESSION, consistency_assessment: badAssessment };
    expect(() => validateRoutineSession(session)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_non_null_observation_without_observation_text", () => {
    const { observation_text: _, ...badObs } = VALID_OBSERVATION;
    const session = { ...VALID_SESSION, observation: badObs };
    expect(() => validateRoutineSession(session)).toThrow(MalformedRoutineResponseError);
  });
});

// --- validateRoutineCarePlanResponse ---

describe("validateRoutineCarePlanResponse", () => {
  it("validates_complete_valid_care_plan_response", () => {
    const result = validateRoutineCarePlanResponse(VALID_CARE_PLAN_RESPONSE);
    expect(result.session_id).toBe(VALID_CARE_PLAN_RESPONSE.session_id);
    expect(result.care_plan_excerpt.excerpt_id).toBe("DEMO-CP-ROUTINE-001");
    expect(result.care_plan_excerpt.source_label).toContain("SYNTHETIC");
  });

  it("rejects_null_input", () => {
    expect(() => validateRoutineCarePlanResponse(null)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_array_input", () => {
    expect(() => validateRoutineCarePlanResponse([VALID_CARE_PLAN_RESPONSE])).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_missing_session_id", () => {
    const { session_id: _, ...rest } = VALID_CARE_PLAN_RESPONSE;
    expect(() => validateRoutineCarePlanResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_missing_state", () => {
    const { state: _, ...rest } = VALID_CARE_PLAN_RESPONSE;
    expect(() => validateRoutineCarePlanResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_missing_care_plan_excerpt", () => {
    const { care_plan_excerpt: _, ...rest } = VALID_CARE_PLAN_RESPONSE;
    expect(() => validateRoutineCarePlanResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_care_plan_excerpt_without_excerpt_id", () => {
    const { excerpt_id: _, ...badExcerpt } = VALID_CARE_PLAN_EXCERPT;
    expect(() => validateRoutineCarePlanResponse({ ...VALID_CARE_PLAN_RESPONSE, care_plan_excerpt: badExcerpt }))
      .toThrow(MalformedRoutineResponseError);
  });

  it("rejects_care_plan_excerpt_without_content", () => {
    const { content: _, ...badExcerpt } = VALID_CARE_PLAN_EXCERPT;
    expect(() => validateRoutineCarePlanResponse({ ...VALID_CARE_PLAN_RESPONSE, care_plan_excerpt: badExcerpt }))
      .toThrow(MalformedRoutineResponseError);
  });

  it("rejects_care_plan_excerpt_without_source_label", () => {
    const { source_label: _, ...badExcerpt } = VALID_CARE_PLAN_EXCERPT;
    expect(() => validateRoutineCarePlanResponse({ ...VALID_CARE_PLAN_RESPONSE, care_plan_excerpt: badExcerpt }))
      .toThrow(MalformedRoutineResponseError);
  });

  it("rejects_care_plan_excerpt_with_non_string_title", () => {
    expect(() => validateRoutineCarePlanResponse({
      ...VALID_CARE_PLAN_RESPONSE,
      care_plan_excerpt: { ...VALID_CARE_PLAN_EXCERPT, title: 42 },
    })).toThrow(MalformedRoutineResponseError);
  });
});

// --- validateRoutineSummaryResponse ---

describe("validateRoutineSummaryResponse", () => {
  it("validates_complete_valid_summary_response", () => {
    const result = validateRoutineSummaryResponse(VALID_SUMMARY_RESPONSE);
    expect(result.session_id).toBe(VALID_SUMMARY_RESPONSE.session_id);
    expect(result.summary.summary_id).toBe(VALID_SUMMARY.summary_id);
    expect(result.summary.record_review_points).toHaveLength(2);
    expect(result.summary.caregiver_observation.attributed_to).toBe("caregiver");
  });

  it("rejects_null_input", () => {
    expect(() => validateRoutineSummaryResponse(null)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_array_input", () => {
    expect(() => validateRoutineSummaryResponse([VALID_SUMMARY_RESPONSE])).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_missing_session_id", () => {
    const { session_id: _, ...rest } = VALID_SUMMARY_RESPONSE;
    expect(() => validateRoutineSummaryResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_missing_summary", () => {
    const { summary: _, ...rest } = VALID_SUMMARY_RESPONSE;
    expect(() => validateRoutineSummaryResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("rejects_summary_without_summary_id", () => {
    const { summary_id: _, ...badSummary } = VALID_SUMMARY;
    expect(() => validateRoutineSummaryResponse({ ...VALID_SUMMARY_RESPONSE, summary: badSummary }))
      .toThrow(MalformedRoutineResponseError);
  });

  it("rejects_summary_without_caregiver_observation", () => {
    const { caregiver_observation: _, ...badSummary } = VALID_SUMMARY;
    expect(() => validateRoutineSummaryResponse({ ...VALID_SUMMARY_RESPONSE, summary: badSummary }))
      .toThrow(MalformedRoutineResponseError);
  });

  it("rejects_caregiver_observation_without_text", () => {
    const { text: _, ...badObs } = VALID_CAREGIVER_OBS_REF;
    const summary = { ...VALID_SUMMARY, caregiver_observation: badObs };
    expect(() => validateRoutineSummaryResponse({ ...VALID_SUMMARY_RESPONSE, summary }))
      .toThrow(MalformedRoutineResponseError);
  });

  it("rejects_summary_with_non_array_record_review_points", () => {
    const summary = { ...VALID_SUMMARY, record_review_points: "not an array" };
    expect(() => validateRoutineSummaryResponse({ ...VALID_SUMMARY_RESPONSE, summary }))
      .toThrow(MalformedRoutineResponseError);
  });

  it("rejects_summary_without_record_note", () => {
    const { record_note: _, ...badSummary } = VALID_SUMMARY;
    expect(() => validateRoutineSummaryResponse({ ...VALID_SUMMARY_RESPONSE, summary: badSummary }))
      .toThrow(MalformedRoutineResponseError);
  });
});
