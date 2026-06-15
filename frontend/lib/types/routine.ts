export interface AuditEntry {
  entry_id: string;
  session_id: string;
  event_type: string;
  actor: "system" | "caregiver";
  source_description: string;
  from_state: string | null;
  to_state: string | null;
  occurred_at: string;
}

export interface Observation {
  observation_id: string;
  session_id: string;
  observation_text: string;
  attributed_to: string;
  recorded_at: string;
  data_mode: string;
}

export interface CarePlanExcerpt {
  excerpt_id: string;
  version: string;
  title: string;
  content: string;
  source_label: string;
  relevant_to: string;
  data_mode: string;
}

export interface CaregiverObservationRef {
  text: string;
  attributed_to: string;
}

export interface CarePlanReference {
  excerpt_id: string;
  version: string;
  title: string;
  source_label: string;
}

export interface RoutineReading {
  label: string;
  description: string;
}

export interface RoutineSnapshotEvent {
  event_id: string;
  event_type: string;
  sensor_id: string;
  data_mode: string;
  event_label: string;
  context_note: string;
  readings: RoutineReading[];
  generated_at: string;
}

export interface RoutineConsistencyAssessment {
  consistency: string;
  reason: string;
  observation_prompt: string;
  data_mode: string;
}

export interface RoutineScenarioSession {
  session_id: string;
  scenario_type: string;
  state: string;
  data_mode: string;
  current_event: RoutineSnapshotEvent;
  consistency_assessment: RoutineConsistencyAssessment | null;
  observation: Observation | null;
  created_at: string;
  updated_at: string;
  audit_history: AuditEntry[];
}

export interface RoutineCarePlanResponse {
  session_id: string;
  state: string;
  data_mode: string;
  care_plan_excerpt: CarePlanExcerpt;
}

export interface RoutineSummary {
  summary_id: string;
  session_id: string;
  routine_signal_record: string;
  consistency_assessment: string;
  caregiver_observation: CaregiverObservationRef;
  care_plan_reference: CarePlanReference;
  record_review_points: string[];
  record_note: string;
  data_mode: string;
  generated_at: string;
}

export interface RoutineSummaryResponse {
  session_id: string;
  state: string;
  data_mode: string;
  summary: RoutineSummary;
}

export type RoutineSessionFetchResult =
  | { status: "session_found"; session: RoutineScenarioSession }
  | { status: "backend_unavailable" }
  | { status: "session_not_found" }
  | { status: "malformed_response" }
  | { status: "configuration_error" };

export type RoutineCarePlanFetchResult =
  | { status: "care_plan_available"; data: RoutineCarePlanResponse }
  | { status: "care_plan_unavailable" }
  | { status: "backend_unavailable" }
  | { status: "session_not_found" }
  | { status: "malformed_response" };

export type RoutineSummaryFetchResult =
  | { status: "summary_available"; data: RoutineSummaryResponse }
  | { status: "summary_unavailable" }
  | { status: "backend_unavailable" }
  | { status: "session_not_found" }
  | { status: "malformed_response" };

export type RoutineSessionViewState =
  | { status: "loading" }
  | {
      status: "session_found";
      session: RoutineScenarioSession;
      carePlan: RoutineCarePlanFetchResult;
      summary: RoutineSummaryFetchResult;
    }
  | { status: "backend_unavailable" }
  | { status: "session_not_found" }
  | { status: "malformed_response" }
  | { status: "configuration_error" };

// --- Mutation response types ---

export interface RoutineConsistencyAssessmentResponse {
  session_id: string;
  state: string;
  data_mode: string;
  consistency_assessment: RoutineConsistencyAssessment;
}

export interface RoutineObservationResponse {
  session_id: string;
  state: string;
  data_mode: string;
  observation: Observation;
}

export interface RoutineResolveResponse {
  session_id: string;
  state: string;
  data_mode: string;
  resolved_at: string;
}

// --- Mutation result unions ---

export type CreateSessionMutationResult =
  | { status: "created"; session: RoutineScenarioSession }
  | { status: "configuration_error" }
  | { status: "backend_unavailable" }
  | { status: "malformed_response" }
  | { status: "unexpected_error"; httpStatus?: number };

export type ConsistencyAssessmentMutationResult =
  | { status: "success"; data: RoutineConsistencyAssessmentResponse }
  | { status: "configuration_error" }
  | { status: "session_not_found" }
  | { status: "conflict" }
  | { status: "backend_unavailable" }
  | { status: "malformed_response" }
  | { status: "unexpected_error"; httpStatus?: number };

export type ObservationMutationResult =
  | { status: "created"; data: RoutineObservationResponse }
  | { status: "configuration_error" }
  | { status: "session_not_found" }
  | { status: "conflict" }
  | { status: "validation_error"; message: string }
  | { status: "backend_unavailable" }
  | { status: "malformed_response" }
  | { status: "unexpected_error"; httpStatus?: number };

export type ResolveMutationResult =
  | { status: "success"; data: RoutineResolveResponse }
  | { status: "configuration_error" }
  | { status: "session_not_found" }
  | { status: "conflict" }
  | { status: "backend_unavailable" }
  | { status: "malformed_response" }
  | { status: "unexpected_error"; httpStatus?: number };
