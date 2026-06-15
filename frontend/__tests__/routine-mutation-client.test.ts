import { describe, it, expect, vi, afterEach } from "vitest";
import {
  createRoutineSession,
  runConsistencyAssessment,
  recordRoutineObservation,
  resolveRoutineSession,
} from "../lib/routine-mutation-client";

const SESSION_ID = "00000000-0000-0000-0000-000000000001";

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

const VALID_SESSION_BODY = {
  session_id: SESSION_ID,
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
      session_id: SESSION_ID,
      event_type: "routine_session_created",
      actor: "system",
      source_description: "scenario_engine",
      from_state: null,
      to_state: "check_initiated",
      occurred_at: "2024-01-01T12:00:00Z",
    },
  ],
};

const VALID_CONSISTENCY_BODY = {
  session_id: SESSION_ID,
  state: "consistency_assessed",
  data_mode: "synthetic_only",
  consistency_assessment: {
    consistency: "consistent",
    reason: "Every reading used the approved pattern.",
    observation_prompt: "Add a caregiver observation to continue.",
    data_mode: "synthetic_only",
  },
};

const VALID_OBSERVATION_BODY = {
  session_id: SESSION_ID,
  state: "observation_recorded",
  data_mode: "synthetic_only",
  observation: {
    observation_id: "ob000001-0000-0000-0000-000000000001",
    session_id: SESSION_ID,
    observation_text: "Caregiver noted stable pattern.",
    attributed_to: "caregiver",
    recorded_at: "2024-01-01T12:05:00Z",
    data_mode: "synthetic_only",
  },
};

const VALID_RESOLVE_BODY = {
  session_id: SESSION_ID,
  state: "resolved",
  data_mode: "synthetic_only",
  resolved_at: "2024-01-01T12:10:00Z",
};

function mockFetch(response: Response) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response));
}

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

// --- createRoutineSession ---

describe("createRoutineSession", () => {
  it("calls_correct_endpoint_with_post_method", async () => {
    const spy = vi.fn().mockResolvedValueOnce(jsonResponse(VALID_SESSION_BODY, 201));
    vi.stubGlobal("fetch", spy);
    await createRoutineSession("http://localhost:8000");
    expect(spy).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/routine-sessions",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("sends_no_request_body", async () => {
    const spy = vi.fn().mockResolvedValueOnce(jsonResponse(VALID_SESSION_BODY, 201));
    vi.stubGlobal("fetch", spy);
    await createRoutineSession("http://localhost:8000");
    const callArg = spy.mock.calls[0][1] as RequestInit;
    expect(callArg.body).toBeUndefined();
  });

  it("returns_created_status_for_201_valid_response", async () => {
    mockFetch(jsonResponse(VALID_SESSION_BODY, 201));
    const result = await createRoutineSession("http://localhost:8000");
    expect(result.status).toBe("created");
    if (result.status === "created") {
      expect(result.session.session_id).toBe(SESSION_ID);
      expect(result.session.state).toBe("check_initiated");
    }
  });

  it("returns_configuration_error_for_missing_url", async () => {
    const result = await createRoutineSession(undefined);
    expect(result.status).toBe("configuration_error");
  });

  it("returns_configuration_error_for_empty_url", async () => {
    const result = await createRoutineSession("");
    expect(result.status).toBe("configuration_error");
  });

  it("returns_backend_unavailable_for_network_failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("Network error")));
    const result = await createRoutineSession("http://localhost:8000");
    expect(result.status).toBe("backend_unavailable");
  });

  it("returns_unexpected_error_for_200_instead_of_201", async () => {
    mockFetch(jsonResponse(VALID_SESSION_BODY, 200));
    const result = await createRoutineSession("http://localhost:8000");
    expect(result.status).toBe("unexpected_error");
  });
});

// --- runConsistencyAssessment ---

describe("runConsistencyAssessment", () => {
  it("calls_correct_endpoint_with_encoded_session_id", async () => {
    const spy = vi.fn().mockResolvedValueOnce(jsonResponse(VALID_CONSISTENCY_BODY, 200));
    vi.stubGlobal("fetch", spy);
    await runConsistencyAssessment("http://localhost:8000", SESSION_ID);
    expect(spy).toHaveBeenCalledWith(
      `http://localhost:8000/api/v1/routine-sessions/${encodeURIComponent(SESSION_ID)}/consistency-assessment`,
      expect.objectContaining({ method: "POST" })
    );
  });

  it("encodes_special_chars_in_session_id", async () => {
    const spy = vi.fn().mockResolvedValueOnce(jsonResponse(VALID_CONSISTENCY_BODY, 200));
    vi.stubGlobal("fetch", spy);
    const idWithSlash = "abc/def";
    await runConsistencyAssessment("http://localhost:8000", idWithSlash);
    const calledUrl = spy.mock.calls[0][0] as string;
    expect(calledUrl).toContain("abc%2Fdef");
  });

  it("returns_success_for_200_valid_response", async () => {
    mockFetch(jsonResponse(VALID_CONSISTENCY_BODY, 200));
    const result = await runConsistencyAssessment("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("success");
    if (result.status === "success") {
      expect(result.data.consistency_assessment.consistency).toBe("consistent");
    }
  });

  it("returns_session_not_found_for_404", async () => {
    mockFetch(new Response("", { status: 404 }));
    const result = await runConsistencyAssessment("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("session_not_found");
  });

  it("returns_conflict_for_409", async () => {
    mockFetch(new Response("", { status: 409 }));
    const result = await runConsistencyAssessment("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("conflict");
  });

  it("returns_backend_unavailable_for_network_failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("Network error")));
    const result = await runConsistencyAssessment("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("backend_unavailable");
  });

  it("returns_malformed_response_for_invalid_json", async () => {
    mockFetch(new Response("not-json", { status: 200 }));
    const result = await runConsistencyAssessment("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("malformed_response");
  });

  it("returns_malformed_response_for_schema_invalid_json", async () => {
    mockFetch(jsonResponse({ session_id: SESSION_ID }, 200));
    const result = await runConsistencyAssessment("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("malformed_response");
  });
});

// --- recordRoutineObservation ---

describe("recordRoutineObservation", () => {
  it("calls_correct_endpoint", async () => {
    const spy = vi.fn().mockResolvedValueOnce(jsonResponse(VALID_OBSERVATION_BODY, 201));
    vi.stubGlobal("fetch", spy);
    await recordRoutineObservation("http://localhost:8000", SESSION_ID, "test observation");
    expect(spy).toHaveBeenCalledWith(
      `http://localhost:8000/api/v1/routine-sessions/${encodeURIComponent(SESSION_ID)}/observations`,
      expect.any(Object)
    );
  });

  it("sends_json_body_with_observation_text", async () => {
    const spy = vi.fn().mockResolvedValueOnce(jsonResponse(VALID_OBSERVATION_BODY, 201));
    vi.stubGlobal("fetch", spy);
    await recordRoutineObservation("http://localhost:8000", SESSION_ID, "test observation");
    const callArg = spy.mock.calls[0][1] as RequestInit;
    expect(callArg.body).toBe(JSON.stringify({ observation_text: "test observation" }));
  });

  it("sends_content_type_json_header", async () => {
    const spy = vi.fn().mockResolvedValueOnce(jsonResponse(VALID_OBSERVATION_BODY, 201));
    vi.stubGlobal("fetch", spy);
    await recordRoutineObservation("http://localhost:8000", SESSION_ID, "test observation");
    const callArg = spy.mock.calls[0][1] as RequestInit;
    const headers = callArg.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBe("application/json");
  });

  it("returns_created_for_201_valid_response", async () => {
    mockFetch(jsonResponse(VALID_OBSERVATION_BODY, 201));
    const result = await recordRoutineObservation(
      "http://localhost:8000",
      SESSION_ID,
      "test observation"
    );
    expect(result.status).toBe("created");
    if (result.status === "created") {
      expect(result.data.observation.observation_text).toBe("Caregiver noted stable pattern.");
    }
  });

  it("returns_session_not_found_for_404", async () => {
    mockFetch(new Response("", { status: 404 }));
    const result = await recordRoutineObservation("http://localhost:8000", SESSION_ID, "obs");
    expect(result.status).toBe("session_not_found");
  });

  it("returns_conflict_for_409", async () => {
    mockFetch(new Response("", { status: 409 }));
    const result = await recordRoutineObservation("http://localhost:8000", SESSION_ID, "obs");
    expect(result.status).toBe("conflict");
  });

  it("returns_validation_error_for_422", async () => {
    mockFetch(new Response("{}", { status: 422 }));
    const result = await recordRoutineObservation("http://localhost:8000", SESSION_ID, "");
    expect(result.status).toBe("validation_error");
    if (result.status === "validation_error") {
      expect(result.message).not.toContain("{");
      expect(result.message.length).toBeGreaterThan(0);
    }
  });

  it("returns_backend_unavailable_for_network_failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("Network error")));
    const result = await recordRoutineObservation("http://localhost:8000", SESSION_ID, "obs");
    expect(result.status).toBe("backend_unavailable");
  });
});

// --- resolveRoutineSession ---

describe("resolveRoutineSession", () => {
  it("calls_correct_endpoint_with_post_method", async () => {
    const spy = vi.fn().mockResolvedValueOnce(jsonResponse(VALID_RESOLVE_BODY, 200));
    vi.stubGlobal("fetch", spy);
    await resolveRoutineSession("http://localhost:8000", SESSION_ID);
    expect(spy).toHaveBeenCalledWith(
      `http://localhost:8000/api/v1/routine-sessions/${encodeURIComponent(SESSION_ID)}/resolve`,
      expect.objectContaining({ method: "POST" })
    );
  });

  it("returns_success_for_200_valid_response", async () => {
    mockFetch(jsonResponse(VALID_RESOLVE_BODY, 200));
    const result = await resolveRoutineSession("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("success");
    if (result.status === "success") {
      expect(result.data.state).toBe("resolved");
      expect(result.data.resolved_at).toBe("2024-01-01T12:10:00Z");
    }
  });

  it("returns_conflict_for_409", async () => {
    mockFetch(new Response("", { status: 409 }));
    const result = await resolveRoutineSession("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("conflict");
  });

  it("returns_backend_unavailable_for_network_failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("Network error")));
    const result = await resolveRoutineSession("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("backend_unavailable");
  });

  it("returns_malformed_response_for_invalid_json", async () => {
    mockFetch(new Response("not-json", { status: 200 }));
    const result = await resolveRoutineSession("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("malformed_response");
  });
});
