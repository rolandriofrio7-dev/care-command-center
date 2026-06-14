import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchHealth } from "../lib/health-client";

const VALID_BODY = {
  status: "ok",
  system: "care-command-center",
  data_mode: "synthetic_only",
  diagnostic: false,
  ai_required: false,
  implemented_phase: "CCC-2C",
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

describe("fetchHealth", () => {
  it("returns_connected_result_for_valid_200_response", async () => {
    mockFetch(okResponse(VALID_BODY));
    const result = await fetchHealth("http://localhost:8000");
    expect(result.status).toBe("connected");
    if (result.status === "connected") {
      expect(result.data).toEqual(VALID_BODY);
    }
  });

  it("uses_cache_no_store", async () => {
    const spy = vi.fn().mockResolvedValueOnce(okResponse(VALID_BODY));
    vi.stubGlobal("fetch", spy);
    await fetchHealth("http://localhost:8000");
    expect(spy).toHaveBeenCalledWith(
      "http://localhost:8000/health",
      expect.objectContaining({ cache: "no-store" })
    );
  });

  it("returns_backend_unavailable_for_network_failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("Network error")));
    const result = await fetchHealth("http://localhost:8000");
    expect(result.status).toBe("backend_unavailable");
  });

  it("returns_backend_unavailable_for_non_success_http_status", async () => {
    mockFetch(new Response("", { status: 503 }));
    const result = await fetchHealth("http://localhost:8000");
    expect(result.status).toBe("backend_unavailable");
  });

  it("returns_malformed_response_for_invalid_json", async () => {
    mockFetch(new Response("not json", { status: 200 }));
    const result = await fetchHealth("http://localhost:8000");
    expect(result.status).toBe("malformed_response");
  });

  it("returns_malformed_response_for_schema_invalid_json", async () => {
    mockFetch(okResponse({ status: "ok" }));
    const result = await fetchHealth("http://localhost:8000");
    expect(result.status).toBe("malformed_response");
  });

  it("returns_configuration_error_for_missing_api_base_url", async () => {
    const result = await fetchHealth(undefined);
    expect(result.status).toBe("configuration_error");
  });

  it("returns_configuration_error_for_empty_api_base_url", async () => {
    const result = await fetchHealth("   ");
    expect(result.status).toBe("configuration_error");
  });

  it("returns_configuration_error_for_invalid_api_base_url", async () => {
    const result = await fetchHealth("not-a-url");
    expect(result.status).toBe("configuration_error");
  });
});
