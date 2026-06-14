import type {
  RoutineSessionFetchResult,
  RoutineCarePlanFetchResult,
  RoutineSummaryFetchResult,
} from "./types/routine";
import {
  validateRoutineSession,
  validateRoutineCarePlanResponse,
  validateRoutineSummaryResponse,
} from "./routine-validator";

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

export async function fetchRoutineSession(
  apiBaseUrl: string | undefined,
  sessionId: string
): Promise<RoutineSessionFetchResult> {
  const base = resolveApiBase(apiBaseUrl);
  if (base === null) {
    return { status: "configuration_error" };
  }

  let response: Response;
  try {
    response = await fetch(
      `${base}/api/v1/routine-sessions/${encodeURIComponent(sessionId)}`,
      { cache: "no-store" }
    );
  } catch {
    return { status: "backend_unavailable" };
  }

  if (response.status === 404) {
    return { status: "session_not_found" };
  }

  if (!response.ok) {
    return { status: "backend_unavailable" };
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    return { status: "malformed_response" };
  }

  try {
    const session = validateRoutineSession(json);
    return { status: "session_found", session };
  } catch {
    return { status: "malformed_response" };
  }
}

export async function fetchRoutineCarePlan(
  apiBaseUrl: string | undefined,
  sessionId: string
): Promise<RoutineCarePlanFetchResult> {
  const base = resolveApiBase(apiBaseUrl);
  if (base === null) {
    return { status: "backend_unavailable" };
  }

  let response: Response;
  try {
    response = await fetch(
      `${base}/api/v1/routine-sessions/${encodeURIComponent(sessionId)}/care-plan`,
      { cache: "no-store" }
    );
  } catch {
    return { status: "backend_unavailable" };
  }

  if (response.status === 404) {
    return { status: "session_not_found" };
  }

  if (response.status === 409) {
    return { status: "care_plan_unavailable" };
  }

  if (!response.ok) {
    return { status: "backend_unavailable" };
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    return { status: "malformed_response" };
  }

  try {
    const data = validateRoutineCarePlanResponse(json);
    return { status: "care_plan_available", data };
  } catch {
    return { status: "malformed_response" };
  }
}

export async function fetchRoutineSummary(
  apiBaseUrl: string | undefined,
  sessionId: string
): Promise<RoutineSummaryFetchResult> {
  const base = resolveApiBase(apiBaseUrl);
  if (base === null) {
    return { status: "backend_unavailable" };
  }

  let response: Response;
  try {
    response = await fetch(
      `${base}/api/v1/routine-sessions/${encodeURIComponent(sessionId)}/summary`,
      { cache: "no-store" }
    );
  } catch {
    return { status: "backend_unavailable" };
  }

  if (response.status === 404) {
    return { status: "session_not_found" };
  }

  if (response.status === 409) {
    return { status: "summary_unavailable" };
  }

  if (!response.ok) {
    return { status: "backend_unavailable" };
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    return { status: "malformed_response" };
  }

  try {
    const data = validateRoutineSummaryResponse(json);
    return { status: "summary_available", data };
  } catch {
    return { status: "malformed_response" };
  }
}
