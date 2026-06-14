import { describe, it, expect } from "vitest";
import { validateHealthResponse, MalformedHealthResponseError } from "../lib/health-validator";

const VALID = {
  status: "ok",
  system: "care-command-center",
  data_mode: "synthetic_only",
  diagnostic: false,
  ai_required: false,
  implemented_phase: "CCC-2C",
};

describe("validateHealthResponse", () => {
  it("validates_complete_valid_health_response", () => {
    const result = validateHealthResponse(VALID);
    expect(result).toEqual(VALID);
  });

  it("rejects_null_input", () => {
    expect(() => validateHealthResponse(null)).toThrow(MalformedHealthResponseError);
  });

  it("rejects_array_input", () => {
    expect(() => validateHealthResponse([VALID])).toThrow(MalformedHealthResponseError);
  });

  it("rejects_non_object_primitive", () => {
    expect(() => validateHealthResponse("ok")).toThrow(MalformedHealthResponseError);
  });

  it("rejects_missing_status_field", () => {
    const { status: _s, ...rest } = VALID;
    expect(() => validateHealthResponse(rest)).toThrow(MalformedHealthResponseError);
  });

  it("rejects_missing_system_field", () => {
    const { system: _s, ...rest } = VALID;
    expect(() => validateHealthResponse(rest)).toThrow(MalformedHealthResponseError);
  });

  it("rejects_missing_data_mode_field", () => {
    const { data_mode: _d, ...rest } = VALID;
    expect(() => validateHealthResponse(rest)).toThrow(MalformedHealthResponseError);
  });

  it("rejects_missing_diagnostic_field", () => {
    const { diagnostic: _d, ...rest } = VALID;
    expect(() => validateHealthResponse(rest)).toThrow(MalformedHealthResponseError);
  });

  it("rejects_missing_ai_required_field", () => {
    const { ai_required: _a, ...rest } = VALID;
    expect(() => validateHealthResponse(rest)).toThrow(MalformedHealthResponseError);
  });

  it("rejects_missing_implemented_phase_field", () => {
    const { implemented_phase: _i, ...rest } = VALID;
    expect(() => validateHealthResponse(rest)).toThrow(MalformedHealthResponseError);
  });

  it("rejects_status_as_non_string", () => {
    expect(() => validateHealthResponse({ ...VALID, status: 1 })).toThrow(MalformedHealthResponseError);
  });

  it("rejects_system_as_non_string", () => {
    expect(() => validateHealthResponse({ ...VALID, system: null })).toThrow(MalformedHealthResponseError);
  });

  it("rejects_data_mode_as_non_string", () => {
    expect(() => validateHealthResponse({ ...VALID, data_mode: true })).toThrow(MalformedHealthResponseError);
  });

  it("rejects_diagnostic_as_non_boolean", () => {
    expect(() => validateHealthResponse({ ...VALID, diagnostic: "false" })).toThrow(MalformedHealthResponseError);
  });

  it("rejects_ai_required_as_non_boolean", () => {
    expect(() => validateHealthResponse({ ...VALID, ai_required: 0 })).toThrow(MalformedHealthResponseError);
  });

  it("rejects_implemented_phase_as_non_string", () => {
    expect(() => validateHealthResponse({ ...VALID, implemented_phase: {} })).toThrow(MalformedHealthResponseError);
  });
});
