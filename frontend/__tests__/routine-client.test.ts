import { describe, it, expect, vi, afterEach } from "vitest";
import {
  fetchRoutineSession,
  fetchRoutineCarePlan,
  fetchRoutineSummary,
} from "../lib/routine-client";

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

const VALID_CARE_PLAN_BODY = {
  session_id: SESSION_ID,
  state: "consistency_assessed",
  data_mode: "synthetic_only",
  care_plan_excerpt: {
    excerpt_id: "DEMO-CP-ROUTINE-001",
    version: "DEMO-V1",
    title: "Routine Monitoring — Demonstration Excerpt",
    content: "Synthetic care-plan content.",
    source_label: "SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED",
    relevant_to: "routine_signal_documentation",
    data_mode: "synthetic_only",
  },
};

const VALID_SUMMARY_BODY = {
  session_id: SESSION_ID,
  state: "observation_recorded",
  data_mode: "synthetic_only",
  summary: {
    summary_id: "su000001-0000-0000-0000-000000000001",
    session_id: SESSION_ID,
    routine_signal_record: "A synthetic routine snapshot was recorded.",
    consistency_assessment: "Every synthetic reading used the approved label.",
    caregiver_observation: { text: "Stable pattern.", attributed_to: "caregiver" },
    care_plan_reference: {
      excerpt_id: "DEMO-CP-ROUTINE-001",
      version: "DEMO-V1",
      title: "Routine Monitoring — Demonstration Excerpt",
      source_label: "SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED",
    },
    record_review_points: ["Approximate time is in the record."],
    record_note: "This summary organizes synthetic demonstration information.",
    data_mode: "synthetic_only",
    generated_at: "2024-01-01T12:10:00Z",
  },
};

function mockFetch(response: Response) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response));
}

function okResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

// --- fetchRoutineSession ---

describe("fetchRoutineSession", () => {
  it("returns_session_found_for_valid_200_response", async () => {
    mockFetch(okResponse(VALID_SESSION_BODY));
    const result = await fetchRoutineSession("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("session_found");
    if (result.status === "session_found") {
      expect(result.session.session_id).toBe(SESSION_ID);
      expect(result.session.state).toBe("check_initiated");
    }
  });

  it("returns_backend_unavailable_for_network_failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("Network error")));
    const result = await fetchRoutineSession("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("backend_unavailable");
  });

  it("returns_session_not_found_for_404_response", async () => {
    mockFetch(new Response("", { status: 404 }));
    const result = await fetchRoutineSession("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("session_not_found");
  });

  it("returns_backend_unavailable_for_non_404_error_status", async () => {
    mockFetch(new Response("", { status: 503 }));
    const result = await fetchRoutineSession("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("backend_unavailable");
  });

  it("returns_malformed_response_for_invalid_json", async () => {
    mockFetch(new Response("not json", { status: 200 }));
    const result = await fetchRoutineSession("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("malformed_response");
  });

  it("returns_malformed_response_for_schema_invalid_json", async () => {
    mockFetch(okResponse({ session_id: SESSION_ID }));
    const result = await fetchRoutineSession("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("malformed_response");
  });

  it("returns_configuration_error_for_missing_api_base_url", async () => {
    const result = await fetchRoutineSession(undefined, SESSION_ID);
    expect(result.status).toBe("configuration_error");
  });

  it("uses_cache_no_store_header", async () => {
    const spy = vi.fn().mockResolvedValueOnce(okResponse(VALID_SESSION_BODY));
    vi.stubGlobal("fetch", spy);
    await fetchRoutineSession("http://localhost:8000", SESSION_ID);
    expect(spy).toHaveBeenCalledWith(
      expect.stringContaining(SESSION_ID),
      expect.objectContaining({ cache: "no-store" })
    );
  });
});

// --- fetchRoutineCarePlan ---

describe("fetchRoutineCarePlan", () => {
  it("returns_care_plan_available_for_valid_200_response", async () => {
    mockFetch(okResponse(VALID_CARE_PLAN_BODY));
    const result = await fetchRoutineCarePlan("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("care_plan_available");
    if (result.status === "care_plan_available") {
      expect(result.data.care_plan_excerpt.excerpt_id).toBe("DEMO-CP-ROUTINE-001");
    }
  });

  it("returns_care_plan_unavailable_for_409_response", async () => {
    mockFetch(new Response("", { status: 409 }));
    const result = await fetchRoutineCarePlan("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("care_plan_unavailable");
  });

  it("returns_session_not_found_for_404_response", async () => {
    mockFetch(new Response("", { status: 404 }));
    const result = await fetchRoutineCarePlan("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("session_not_found");
  });

  it("returns_backend_unavailable_for_network_failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("Network error")));
    const result = await fetchRoutineCarePlan("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("backend_unavailable");
  });

  it("returns_malformed_response_for_invalid_json", async () => {
    mockFetch(new Response("not json", { status: 200 }));
    const result = await fetchRoutineCarePlan("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("malformed_response");
  });

  it("returns_malformed_response_for_schema_invalid_json", async () => {
    mockFetch(okResponse({ session_id: SESSION_ID }));
    const result = await fetchRoutineCarePlan("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("malformed_response");
  });
});

// --- fetchRoutineSummary ---

describe("fetchRoutineSummary", () => {
  it("returns_summary_available_for_valid_200_response", async () => {
    mockFetch(okResponse(VALID_SUMMARY_BODY));
    const result = await fetchRoutineSummary("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("summary_available");
    if (result.status === "summary_available") {
      expect(result.data.summary.summary_id).toBe("su000001-0000-0000-0000-000000000001");
    }
  });

  it("returns_summary_unavailable_for_409_response", async () => {
    mockFetch(new Response("", { status: 409 }));
    const result = await fetchRoutineSummary("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("summary_unavailable");
  });

  it("returns_session_not_found_for_404_response", async () => {
    mockFetch(new Response("", { status: 404 }));
    const result = await fetchRoutineSummary("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("session_not_found");
  });

  it("returns_backend_unavailable_for_network_failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("Network error")));
    const result = await fetchRoutineSummary("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("backend_unavailable");
  });

  it("returns_malformed_response_for_invalid_json", async () => {
    mockFetch(new Response("not json", { status: 200 }));
    const result = await fetchRoutineSummary("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("malformed_response");
  });

  it("returns_malformed_response_for_schema_invalid_json", async () => {
    mockFetch(okResponse({ session_id: SESSION_ID }));
    const result = await fetchRoutineSummary("http://localhost:8000", SESSION_ID);
    expect(result.status).toBe("malformed_response");
  });
});
