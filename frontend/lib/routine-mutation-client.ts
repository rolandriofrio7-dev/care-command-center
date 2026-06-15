import type {
  CreateSessionMutationResult,
  ConsistencyAssessmentMutationResult,
  ObservationMutationResult,
  ResolveMutationResult,
} from "./types/routine";
import {
  validateCreateSessionResponse,
  validateConsistencyAssessmentResponse,
  validateObservationResponse,
  validateResolveResponse,
} from "./routine-mutation-validator";

function resolveApiBase(apiBaseUrl: string | undefined): string | null {
  if (apiBaseUrl === undefined || apiBaseUrl.trim() === "") {
    return null;
  }
  let url: URL;
  try {
    url = new URL(apiBaseUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return null;
  }
  return url.origin;
}

export async function createRoutineSession(
  apiBaseUrl: string | undefined
): Promise<CreateSessionMutationResult> {
  const base = resolveApiBase(apiBaseUrl);
  if (base === null) {
    return { status: "configuration_error" };
  }

  let response: Response;
  try {
    response = await fetch(`${base}/api/v1/routine-sessions`, { method: "POST" });
  } catch {
    return { status: "backend_unavailable" };
  }

  if (response.status !== 201) {
    return { status: "unexpected_error", httpStatus: response.status };
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    return { status: "malformed_response" };
  }

  try {
    const session = validateCreateSessionResponse(json);
    return { status: "created", session };
  } catch {
    return { status: "malformed_response" };
  }
}

export async function runConsistencyAssessment(
  apiBaseUrl: string | undefined,
  sessionId: string
): Promise<ConsistencyAssessmentMutationResult> {
  const base = resolveApiBase(apiBaseUrl);
  if (base === null) {
    return { status: "configuration_error" };
  }

  let response: Response;
  try {
    response = await fetch(
      `${base}/api/v1/routine-sessions/${encodeURIComponent(sessionId)}/consistency-assessment`,
      { method: "POST" }
    );
  } catch {
    return { status: "backend_unavailable" };
  }

  if (response.status === 404) return { status: "session_not_found" };
  if (response.status === 409) return { status: "conflict" };
  if (response.status !== 200) return { status: "unexpected_error", httpStatus: response.status };

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    return { status: "malformed_response" };
  }

  try {
    const data = validateConsistencyAssessmentResponse(json);
    return { status: "success", data };
  } catch {
    return { status: "malformed_response" };
  }
}

export async function recordRoutineObservation(
  apiBaseUrl: string | undefined,
  sessionId: string,
  observationText: string
): Promise<ObservationMutationResult> {
  const base = resolveApiBase(apiBaseUrl);
  if (base === null) {
    return { status: "configuration_error" };
  }

  let response: Response;
  try {
    response = await fetch(
      `${base}/api/v1/routine-sessions/${encodeURIComponent(sessionId)}/observations`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ observation_text: observationText }),
      }
    );
  } catch {
    return { status: "backend_unavailable" };
  }

  if (response.status === 404) return { status: "session_not_found" };
  if (response.status === 409) return { status: "conflict" };
  if (response.status === 422) {
    return {
      status: "validation_error",
      message:
        "Observation text must not be empty and must not exceed 1000 characters after trimming.",
    };
  }
  if (response.status !== 201) return { status: "unexpected_error", httpStatus: response.status };

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    return { status: "malformed_response" };
  }

  try {
    const data = validateObservationResponse(json);
    return { status: "created", data };
  } catch {
    return { status: "malformed_response" };
  }
}

export async function resolveRoutineSession(
  apiBaseUrl: string | undefined,
  sessionId: string
): Promise<ResolveMutationResult> {
  const base = resolveApiBase(apiBaseUrl);
  if (base === null) {
    return { status: "configuration_error" };
  }

  let response: Response;
  try {
    response = await fetch(
      `${base}/api/v1/routine-sessions/${encodeURIComponent(sessionId)}/resolve`,
      { method: "POST" }
    );
  } catch {
    return { status: "backend_unavailable" };
  }

  if (response.status === 404) return { status: "session_not_found" };
  if (response.status === 409) return { status: "conflict" };
  if (response.status !== 200) return { status: "unexpected_error", httpStatus: response.status };

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    return { status: "malformed_response" };
  }

  try {
    const data = validateResolveResponse(json);
    return { status: "success", data };
  } catch {
    return { status: "malformed_response" };
  }
}
