import type {
  AuditEntry,
  CarePlanExcerpt,
  CaregiverObservationRef,
  CarePlanReference,
  Observation,
  RoutineConsistencyAssessment,
  RoutineReading,
  RoutineScenarioSession,
  RoutineSnapshotEvent,
  RoutineCarePlanResponse,
  RoutineSummary,
  RoutineSummaryResponse,
} from "./types/routine";

export class MalformedRoutineResponseError extends Error {
  constructor(reason: string) {
    super(`Malformed routine response: ${reason}`);
    this.name = "MalformedRoutineResponseError";
  }
}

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

function requireArray(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new MalformedRoutineResponseError(`${field} must be an array`);
  }
  return value;
}

function validateReading(value: unknown, index: number): RoutineReading {
  const obj = requireObject(value, `readings[${index}]`);
  return {
    label: requireString(obj["label"], `readings[${index}].label`),
    description: requireString(obj["description"], `readings[${index}].description`),
  };
}

function validateSnapshotEvent(value: unknown): RoutineSnapshotEvent {
  const obj = requireObject(value, "current_event");
  const readingsRaw = requireArray(obj["readings"], "current_event.readings");
  return {
    event_id: requireString(obj["event_id"], "current_event.event_id"),
    event_type: requireString(obj["event_type"], "current_event.event_type"),
    sensor_id: requireString(obj["sensor_id"], "current_event.sensor_id"),
    data_mode: requireString(obj["data_mode"], "current_event.data_mode"),
    event_label: requireString(obj["event_label"], "current_event.event_label"),
    context_note: requireString(obj["context_note"], "current_event.context_note"),
    readings: readingsRaw.map((r, i) => validateReading(r, i)),
    generated_at: requireString(obj["generated_at"], "current_event.generated_at"),
  };
}

function validateConsistencyAssessment(value: unknown): RoutineConsistencyAssessment {
  const obj = requireObject(value, "consistency_assessment");
  return {
    consistency: requireString(obj["consistency"], "consistency_assessment.consistency"),
    reason: requireString(obj["reason"], "consistency_assessment.reason"),
    observation_prompt: requireString(obj["observation_prompt"], "consistency_assessment.observation_prompt"),
    data_mode: requireString(obj["data_mode"], "consistency_assessment.data_mode"),
  };
}

function validateObservation(value: unknown): Observation {
  const obj = requireObject(value, "observation");
  return {
    observation_id: requireString(obj["observation_id"], "observation.observation_id"),
    session_id: requireString(obj["session_id"], "observation.session_id"),
    observation_text: requireString(obj["observation_text"], "observation.observation_text"),
    attributed_to: requireString(obj["attributed_to"], "observation.attributed_to"),
    recorded_at: requireString(obj["recorded_at"], "observation.recorded_at"),
    data_mode: requireString(obj["data_mode"], "observation.data_mode"),
  };
}

function validateAuditEntry(value: unknown, index: number): AuditEntry {
  const obj = requireObject(value, `audit_history[${index}]`);
  const fromState = obj["from_state"];
  const toState = obj["to_state"];
  return {
    entry_id: requireString(obj["entry_id"], `audit_history[${index}].entry_id`),
    session_id: requireString(obj["session_id"], `audit_history[${index}].session_id`),
    event_type: requireString(obj["event_type"], `audit_history[${index}].event_type`),
    actor: requireString(obj["actor"], `audit_history[${index}].actor`) as "system" | "caregiver",
    source_description: requireString(obj["source_description"], `audit_history[${index}].source_description`),
    from_state: fromState === null || fromState === undefined
      ? null
      : requireString(fromState, `audit_history[${index}].from_state`),
    to_state: toState === null || toState === undefined
      ? null
      : requireString(toState, `audit_history[${index}].to_state`),
    occurred_at: requireString(obj["occurred_at"], `audit_history[${index}].occurred_at`),
  };
}

export function validateRoutineSession(value: unknown): RoutineScenarioSession {
  const obj = requireObject(value, "session");
  const auditRaw = requireArray(obj["audit_history"], "audit_history");
  const consistencyRaw = obj["consistency_assessment"];
  const observationRaw = obj["observation"];
  return {
    session_id: requireString(obj["session_id"], "session_id"),
    scenario_type: requireString(obj["scenario_type"], "scenario_type"),
    state: requireString(obj["state"], "state"),
    data_mode: requireString(obj["data_mode"], "data_mode"),
    current_event: validateSnapshotEvent(obj["current_event"]),
    consistency_assessment:
      consistencyRaw === null || consistencyRaw === undefined
        ? null
        : validateConsistencyAssessment(consistencyRaw),
    observation:
      observationRaw === null || observationRaw === undefined
        ? null
        : validateObservation(observationRaw),
    created_at: requireString(obj["created_at"], "created_at"),
    updated_at: requireString(obj["updated_at"], "updated_at"),
    audit_history: auditRaw.map((entry, i) => validateAuditEntry(entry, i)),
  };
}

function validateCarePlanExcerpt(value: unknown): CarePlanExcerpt {
  const obj = requireObject(value, "care_plan_excerpt");
  return {
    excerpt_id: requireString(obj["excerpt_id"], "care_plan_excerpt.excerpt_id"),
    version: requireString(obj["version"], "care_plan_excerpt.version"),
    title: requireString(obj["title"], "care_plan_excerpt.title"),
    content: requireString(obj["content"], "care_plan_excerpt.content"),
    source_label: requireString(obj["source_label"], "care_plan_excerpt.source_label"),
    relevant_to: requireString(obj["relevant_to"], "care_plan_excerpt.relevant_to"),
    data_mode: requireString(obj["data_mode"], "care_plan_excerpt.data_mode"),
  };
}

export function validateRoutineCarePlanResponse(value: unknown): RoutineCarePlanResponse {
  const obj = requireObject(value, "care_plan_response");
  return {
    session_id: requireString(obj["session_id"], "session_id"),
    state: requireString(obj["state"], "state"),
    data_mode: requireString(obj["data_mode"], "data_mode"),
    care_plan_excerpt: validateCarePlanExcerpt(obj["care_plan_excerpt"]),
  };
}

function validateCaregiverObservationRef(value: unknown): CaregiverObservationRef {
  const obj = requireObject(value, "caregiver_observation");
  return {
    text: requireString(obj["text"], "caregiver_observation.text"),
    attributed_to: requireString(obj["attributed_to"], "caregiver_observation.attributed_to"),
  };
}

function validateCarePlanReference(value: unknown): CarePlanReference {
  const obj = requireObject(value, "care_plan_reference");
  return {
    excerpt_id: requireString(obj["excerpt_id"], "care_plan_reference.excerpt_id"),
    version: requireString(obj["version"], "care_plan_reference.version"),
    title: requireString(obj["title"], "care_plan_reference.title"),
    source_label: requireString(obj["source_label"], "care_plan_reference.source_label"),
  };
}

function validateRoutineSummaryBody(value: unknown): RoutineSummary {
  const obj = requireObject(value, "summary");
  const reviewPointsRaw = requireArray(obj["record_review_points"], "summary.record_review_points");
  return {
    summary_id: requireString(obj["summary_id"], "summary.summary_id"),
    session_id: requireString(obj["session_id"], "summary.session_id"),
    routine_signal_record: requireString(obj["routine_signal_record"], "summary.routine_signal_record"),
    consistency_assessment: requireString(obj["consistency_assessment"], "summary.consistency_assessment"),
    caregiver_observation: validateCaregiverObservationRef(obj["caregiver_observation"]),
    care_plan_reference: validateCarePlanReference(obj["care_plan_reference"]),
    record_review_points: reviewPointsRaw.map((point, i) =>
      requireString(point, `summary.record_review_points[${i}]`)
    ),
    record_note: requireString(obj["record_note"], "summary.record_note"),
    data_mode: requireString(obj["data_mode"], "summary.data_mode"),
    generated_at: requireString(obj["generated_at"], "summary.generated_at"),
  };
}

export function validateRoutineSummaryResponse(value: unknown): RoutineSummaryResponse {
  const obj = requireObject(value, "summary_response");
  return {
    session_id: requireString(obj["session_id"], "session_id"),
    state: requireString(obj["state"], "state"),
    data_mode: requireString(obj["data_mode"], "data_mode"),
    summary: validateRoutineSummaryBody(obj["summary"]),
  };
}
