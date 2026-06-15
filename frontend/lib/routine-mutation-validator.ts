import { validateRoutineSession, MalformedRoutineResponseError } from "./routine-validator";
import type {
  RoutineConsistencyAssessmentResponse,
  RoutineObservationResponse,
  RoutineResolveResponse,
  RoutineScenarioSession,
} from "./types/routine";

function requireObject(value: unknown, field: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new MalformedRoutineResponseError(`${field} must be a plain object`);
  }
  return value as Record<string, unknown>;
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string") {
    throw new MalformedRoutineResponseError(`${field} must be a string`);
  }
  return value;
}

export function validateCreateSessionResponse(value: unknown): RoutineScenarioSession {
  return validateRoutineSession(value);
}

export function validateConsistencyAssessmentResponse(
  value: unknown
): RoutineConsistencyAssessmentResponse {
  const obj = requireObject(value, "consistency_assessment_response");
  const assessmentRaw = obj["consistency_assessment"];
  const assessmentObj = requireObject(assessmentRaw, "consistency_assessment");
  return {
    session_id: requireString(obj["session_id"], "session_id"),
    state: requireString(obj["state"], "state"),
    data_mode: requireString(obj["data_mode"], "data_mode"),
    consistency_assessment: {
      consistency: requireString(assessmentObj["consistency"], "consistency_assessment.consistency"),
      reason: requireString(assessmentObj["reason"], "consistency_assessment.reason"),
      observation_prompt: requireString(
        assessmentObj["observation_prompt"],
        "consistency_assessment.observation_prompt"
      ),
      data_mode: requireString(assessmentObj["data_mode"], "consistency_assessment.data_mode"),
    },
  };
}

export function validateObservationResponse(value: unknown): RoutineObservationResponse {
  const obj = requireObject(value, "observation_response");
  const observationRaw = obj["observation"];
  const observationObj = requireObject(observationRaw, "observation");
  return {
    session_id: requireString(obj["session_id"], "session_id"),
    state: requireString(obj["state"], "state"),
    data_mode: requireString(obj["data_mode"], "data_mode"),
    observation: {
      observation_id: requireString(observationObj["observation_id"], "observation.observation_id"),
      session_id: requireString(observationObj["session_id"], "observation.session_id"),
      observation_text: requireString(
        observationObj["observation_text"],
        "observation.observation_text"
      ),
      attributed_to: requireString(observationObj["attributed_to"], "observation.attributed_to"),
      recorded_at: requireString(observationObj["recorded_at"], "observation.recorded_at"),
      data_mode: requireString(observationObj["data_mode"], "observation.data_mode"),
    },
  };
}

export function validateResolveResponse(value: unknown): RoutineResolveResponse {
  const obj = requireObject(value, "resolve_response");
  return {
    session_id: requireString(obj["session_id"], "session_id"),
    state: requireString(obj["state"], "state"),
    data_mode: requireString(obj["data_mode"], "data_mode"),
    resolved_at: requireString(obj["resolved_at"], "resolved_at"),
  };
}
