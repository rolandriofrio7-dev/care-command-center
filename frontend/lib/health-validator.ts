import type { HealthResponse } from "./types/health";

export class MalformedHealthResponseError extends Error {
  constructor(reason: string) {
    super(`Malformed health response: ${reason}`);
    this.name = "MalformedHealthResponseError";
  }
}

export function validateHealthResponse(value: unknown): HealthResponse {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new MalformedHealthResponseError("response is not a plain object");
  }

  const obj = value as Record<string, unknown>;

  if (typeof obj["status"] !== "string") {
    throw new MalformedHealthResponseError("status must be a string");
  }
  if (typeof obj["system"] !== "string") {
    throw new MalformedHealthResponseError("system must be a string");
  }
  if (typeof obj["data_mode"] !== "string") {
    throw new MalformedHealthResponseError("data_mode must be a string");
  }
  if (typeof obj["diagnostic"] !== "boolean") {
    throw new MalformedHealthResponseError("diagnostic must be a boolean");
  }
  if (typeof obj["ai_required"] !== "boolean") {
    throw new MalformedHealthResponseError("ai_required must be a boolean");
  }
  if (typeof obj["implemented_phase"] !== "string") {
    throw new MalformedHealthResponseError("implemented_phase must be a string");
  }

  return {
    status: obj["status"] as string,
    system: obj["system"] as string,
    data_mode: obj["data_mode"] as string,
    diagnostic: obj["diagnostic"] as boolean,
    ai_required: obj["ai_required"] as boolean,
    implemented_phase: obj["implemented_phase"] as string,
  };
}
