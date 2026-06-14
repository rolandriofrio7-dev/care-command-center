import type { HealthFetchResult } from "./types/health";
import { validateHealthResponse } from "./health-validator";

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

export async function fetchHealth(
  apiBaseUrl: string | undefined
): Promise<HealthFetchResult> {
  const base = resolveApiBase(apiBaseUrl);
  if (base === null) {
    return { status: "configuration_error" };
  }

  let response: Response;
  try {
    response = await fetch(`${base}/health`, { cache: "no-store" });
  } catch {
    return { status: "backend_unavailable" };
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
    const data = validateHealthResponse(json);
    return { status: "connected", data };
  } catch {
    return { status: "malformed_response" };
  }
}
