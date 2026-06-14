export interface HealthResponse {
  status: string;
  system: string;
  data_mode: string;
  diagnostic: boolean;
  ai_required: boolean;
  implemented_phase: string;
}

export type HealthFetchResult =
  | { status: "connected"; data: HealthResponse }
  | { status: "backend_unavailable" }
  | { status: "malformed_response" }
  | { status: "configuration_error" };

export type HealthViewState = { status: "loading" } | HealthFetchResult;
