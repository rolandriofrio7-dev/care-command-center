import { describe, it, expect } from "vitest";
import {
  validateCreateSessionResponse,
  validateConsistencyAssessmentResponse,
  validateObservationResponse,
  validateResolveResponse,
} from "../lib/routine-mutation-validator";
import { MalformedRoutineResponseError } from "../lib/routine-validator";

// --- Shared fixtures ---

const VALID_EVENT = {
  event_id: "ev000001-0000-0000-0000-000000000001",
  event_type: "routine_snapshot",
  sensor_id: "DEMO-SENSOR-A1",
  data_mode: "synthetic_only",
  event_label: "consistent_pattern",
  context_note: "Synthetic snapshot.",
  readings: [{ label: "consistent", description: "Baseline." }],
  generated_at: "2024-01-01T12:00:00Z",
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
  audit_history: [
    {
      entry_id: "ae000001-0000-0000-0000-000000000001",
      session_id: "00000000-0000-0000-0000-000000000001",
      event_type: "routine_session_created",
      actor: "system",
      source_description: "scenario_engine",
      from_state: null,
      to_state: "check_initiated",
      occurred_at: "2024-01-01T12:00:00Z",
    },
  ],
};

const VALID_CONSISTENCY_ASSESSMENT = {
  consistency: "consistent",
  reason: "Every reading used the approved pattern.",
  observation_prompt: "Add a caregiver observation to continue.",
  data_mode: "synthetic_only",
};

const VALID_CONSISTENCY_RESPONSE = {
  session_id: "00000000-0000-0000-0000-000000000001",
  state: "consistency_assessed",
  data_mode: "synthetic_only",
  consistency_assessment: VALID_CONSISTENCY_ASSESSMENT,
};

const VALID_OBSERVATION = {
  observation_id: "ob000001-0000-0000-0000-000000000001",
  session_id: "00000000-0000-0000-0000-000000000001",
  observation_text: "Caregiver noted stable pattern.",
  attributed_to: "caregiver",
  recorded_at: "2024-01-01T12:05:00Z",
  data_mode: "synthetic_only",
};

const VALID_OBSERVATION_RESPONSE = {
  session_id: "00000000-0000-0000-0000-000000000001",
  state: "observation_recorded",
  data_mode: "synthetic_only",
  observation: VALID_OBSERVATION,
};

const VALID_RESOLVE_RESPONSE = {
  session_id: "00000000-0000-0000-0000-000000000001",
  state: "resolved",
  data_mode: "synthetic_only",
  resolved_at: "2024-01-01T12:10:00Z",
};

// --- validateCreateSessionResponse ---

describe("validateCreateSessionResponse", () => {
  it("valid_session_delegates_to_existing_validator_and_returns_typed_object", () => {
    const result = validateCreateSessionResponse(VALID_SESSION);
    expect(result.session_id).toBe("00000000-0000-0000-0000-000000000001");
    expect(result.state).toBe("check_initiated");
  });

  it("null_top_level_throws_malformed_error", () => {
    expect(() => validateCreateSessionResponse(null)).toThrow(MalformedRoutineResponseError);
  });

  it("array_top_level_throws_malformed_error", () => {
    expect(() => validateCreateSessionResponse([VALID_SESSION])).toThrow(MalformedRoutineResponseError);
  });

  it("wrong_primitive_top_level_throws_malformed_error", () => {
    expect(() => validateCreateSessionResponse("not-an-object")).toThrow(MalformedRoutineResponseError);
  });
});

// --- validateConsistencyAssessmentResponse ---

describe("validateConsistencyAssessmentResponse", () => {
  it("valid_response_returns_typed_object", () => {
    const result = validateConsistencyAssessmentResponse(VALID_CONSISTENCY_RESPONSE);
    expect(result.session_id).toBe("00000000-0000-0000-0000-000000000001");
    expect(result.state).toBe("consistency_assessed");
    expect(result.consistency_assessment.consistency).toBe("consistent");
    expect(result.consistency_assessment.observation_prompt).toBe("Add a caregiver observation to continue.");
  });

  it("null_top_level_throws_malformed_error", () => {
    expect(() => validateConsistencyAssessmentResponse(null)).toThrow(MalformedRoutineResponseError);
  });

  it("array_top_level_throws_malformed_error", () => {
    expect(() => validateConsistencyAssessmentResponse([])).toThrow(MalformedRoutineResponseError);
  });

  it("missing_session_id_throws_malformed_error", () => {
    const { session_id: _, ...rest } = VALID_CONSISTENCY_RESPONSE;
    expect(() => validateConsistencyAssessmentResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("missing_state_throws_malformed_error", () => {
    const { state: _, ...rest } = VALID_CONSISTENCY_RESPONSE;
    expect(() => validateConsistencyAssessmentResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("missing_data_mode_throws_malformed_error", () => {
    const { data_mode: _, ...rest } = VALID_CONSISTENCY_RESPONSE;
    expect(() => validateConsistencyAssessmentResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("missing_consistency_assessment_throws_malformed_error", () => {
    const { consistency_assessment: _, ...rest } = VALID_CONSISTENCY_RESPONSE;
    expect(() => validateConsistencyAssessmentResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("null_consistency_assessment_throws_malformed_error", () => {
    expect(() =>
      validateConsistencyAssessmentResponse({ ...VALID_CONSISTENCY_RESPONSE, consistency_assessment: null })
    ).toThrow(MalformedRoutineResponseError);
  });

  it("missing_assessment_consistency_field_throws_malformed_error", () => {
    const { consistency: _, ...restAssessment } = VALID_CONSISTENCY_ASSESSMENT;
    expect(() =>
      validateConsistencyAssessmentResponse({ ...VALID_CONSISTENCY_RESPONSE, consistency_assessment: restAssessment })
    ).toThrow(MalformedRoutineResponseError);
  });

  it("missing_assessment_observation_prompt_throws_malformed_error", () => {
    const { observation_prompt: _, ...restAssessment } = VALID_CONSISTENCY_ASSESSMENT;
    expect(() =>
      validateConsistencyAssessmentResponse({ ...VALID_CONSISTENCY_RESPONSE, consistency_assessment: restAssessment })
    ).toThrow(MalformedRoutineResponseError);
  });
});

// --- validateObservationResponse ---

describe("validateObservationResponse", () => {
  it("valid_response_returns_typed_object", () => {
    const result = validateObservationResponse(VALID_OBSERVATION_RESPONSE);
    expect(result.session_id).toBe("00000000-0000-0000-0000-000000000001");
    expect(result.state).toBe("observation_recorded");
    expect(result.observation.observation_text).toBe("Caregiver noted stable pattern.");
    expect(result.observation.attributed_to).toBe("caregiver");
  });

  it("null_top_level_throws_malformed_error", () => {
    expect(() => validateObservationResponse(null)).toThrow(MalformedRoutineResponseError);
  });

  it("array_top_level_throws_malformed_error", () => {
    expect(() => validateObservationResponse([])).toThrow(MalformedRoutineResponseError);
  });

  it("missing_session_id_throws_malformed_error", () => {
    const { session_id: _, ...rest } = VALID_OBSERVATION_RESPONSE;
    expect(() => validateObservationResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("missing_observation_throws_malformed_error", () => {
    const { observation: _, ...rest } = VALID_OBSERVATION_RESPONSE;
    expect(() => validateObservationResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("null_observation_throws_malformed_error", () => {
    expect(() =>
      validateObservationResponse({ ...VALID_OBSERVATION_RESPONSE, observation: null })
    ).toThrow(MalformedRoutineResponseError);
  });

  it("missing_observation_id_throws_malformed_error", () => {
    const { observation_id: _, ...restObs } = VALID_OBSERVATION;
    expect(() =>
      validateObservationResponse({ ...VALID_OBSERVATION_RESPONSE, observation: restObs })
    ).toThrow(MalformedRoutineResponseError);
  });

  it("missing_observation_session_id_throws_malformed_error", () => {
    const { session_id: _, ...restObs } = VALID_OBSERVATION;
    expect(() =>
      validateObservationResponse({ ...VALID_OBSERVATION_RESPONSE, observation: restObs })
    ).toThrow(MalformedRoutineResponseError);
  });

  it("missing_observation_text_throws_malformed_error", () => {
    const { observation_text: _, ...restObs } = VALID_OBSERVATION;
    expect(() =>
      validateObservationResponse({ ...VALID_OBSERVATION_RESPONSE, observation: restObs })
    ).toThrow(MalformedRoutineResponseError);
  });

  it("missing_observation_data_mode_throws_malformed_error", () => {
    const { data_mode: _, ...restObs } = VALID_OBSERVATION;
    expect(() =>
      validateObservationResponse({ ...VALID_OBSERVATION_RESPONSE, observation: restObs })
    ).toThrow(MalformedRoutineResponseError);
  });
});

// --- validateResolveResponse ---

describe("validateResolveResponse", () => {
  it("valid_response_returns_typed_object", () => {
    const result = validateResolveResponse(VALID_RESOLVE_RESPONSE);
    expect(result.session_id).toBe("00000000-0000-0000-0000-000000000001");
    expect(result.state).toBe("resolved");
    expect(result.data_mode).toBe("synthetic_only");
    expect(result.resolved_at).toBe("2024-01-01T12:10:00Z");
  });

  it("null_top_level_throws_malformed_error", () => {
    expect(() => validateResolveResponse(null)).toThrow(MalformedRoutineResponseError);
  });

  it("array_top_level_throws_malformed_error", () => {
    expect(() => validateResolveResponse([])).toThrow(MalformedRoutineResponseError);
  });

  it("missing_session_id_throws_malformed_error", () => {
    const { session_id: _, ...rest } = VALID_RESOLVE_RESPONSE;
    expect(() => validateResolveResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("missing_state_throws_malformed_error", () => {
    const { state: _, ...rest } = VALID_RESOLVE_RESPONSE;
    expect(() => validateResolveResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("missing_data_mode_throws_malformed_error", () => {
    const { data_mode: _, ...rest } = VALID_RESOLVE_RESPONSE;
    expect(() => validateResolveResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("missing_resolved_at_throws_malformed_error", () => {
    const { resolved_at: _, ...rest } = VALID_RESOLVE_RESPONSE;
    expect(() => validateResolveResponse(rest)).toThrow(MalformedRoutineResponseError);
  });

  it("resolved_at_number_throws_malformed_error", () => {
    expect(() =>
      validateResolveResponse({ ...VALID_RESOLVE_RESPONSE, resolved_at: 1704110200 })
    ).toThrow(MalformedRoutineResponseError);
  });
});
