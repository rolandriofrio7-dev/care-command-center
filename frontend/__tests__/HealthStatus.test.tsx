import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HealthStatus from "../components/HealthStatus";
import * as healthClient from "../lib/health-client";

const VALID_DATA = {
  status: "ok" as const,
  system: "care-command-center",
  data_mode: "synthetic_only",
  diagnostic: false,
  ai_required: false,
  implemented_phase: "CCC-2C",
};

const PROHIBITED = [
  "diagnosis",
  "diagnose",
  "normal",
  "abnormal",
  "emergency",
  "urgent",
  "critical",
  "danger",
  "safe",
  "unsafe",
  "warning",
  "alert",
  "treatment",
  "medication",
  "recommend",
];

beforeEach(() => {
  vi.spyOn(healthClient, "fetchHealth").mockResolvedValue({
    status: "connected",
    data: VALID_DATA,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("HealthStatus", () => {
  it("renders_loading_state", () => {
    vi.spyOn(healthClient, "fetchHealth").mockReturnValue(new Promise(() => {}));
    render(<HealthStatus />);
    expect(screen.getByText(/connecting/i)).toBeInTheDocument();
  });

  it("renders_connected_state", async () => {
    render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.getByText(/demonstration system connected/i)).toBeInTheDocument();
    });
  });

  it("displays_live_implemented_phase", async () => {
    render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.getByText("CCC-2C")).toBeInTheDocument();
    });
  });

  it("displays_live_data_mode", async () => {
    render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.getByText("synthetic_only")).toBeInTheDocument();
    });
  });

  it("renders_backend_unavailable_state", async () => {
    vi.spyOn(healthClient, "fetchHealth").mockResolvedValue({ status: "backend_unavailable" });
    render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.getByText(/not reachable/i)).toBeInTheDocument();
    });
  });

  it("renders_malformed_response_state", async () => {
    vi.spyOn(healthClient, "fetchHealth").mockResolvedValue({ status: "malformed_response" });
    render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.getByText(/unexpected response format/i)).toBeInTheDocument();
    });
  });

  it("renders_configuration_error_state", async () => {
    vi.spyOn(healthClient, "fetchHealth").mockResolvedValue({ status: "configuration_error" });
    render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.getByText(/configuration error/i)).toBeInTheDocument();
    });
  });

  it("contains_live_region", () => {
    render(<HealthStatus />);
    expect(document.querySelector('[role="status"]')).not.toBeNull();
  });

  it("does_not_expose_raw_exception_text", async () => {
    vi.spyOn(healthClient, "fetchHealth").mockResolvedValue({ status: "backend_unavailable" });
    render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.queryByText(/error/i)).toBeNull();
      expect(screen.queryByText(/exception/i)).toBeNull();
      expect(screen.queryByText(/stack/i)).toBeNull();
    });
  });

  it("contains_no_prohibited_frontend_authored_language", async () => {
    render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.getByText(/demonstration system connected/i)).toBeInTheDocument();
    });
    const content = document.body.textContent?.toLowerCase() ?? "";
    for (const term of PROHIBITED) {
      expect(content, `Prohibited term found: "${term}"`).not.toContain(term);
    }
  });

  it("shows_retry_control_for_recoverable_error_states", async () => {
    vi.spyOn(healthClient, "fetchHealth").mockResolvedValue({ status: "backend_unavailable" });
    render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /retry connection/i })).toBeInTheDocument();
    });

    vi.spyOn(healthClient, "fetchHealth").mockResolvedValue({ status: "malformed_response" });
    render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: /retry connection/i }).length).toBeGreaterThan(0);
    });

    vi.spyOn(healthClient, "fetchHealth").mockResolvedValue({ status: "configuration_error" });
    const { container } = render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.getByText(/configuration error/i)).toBeInTheDocument();
    });
    expect(container.querySelector("button")).toBeNull();
  });

  it("retry_control_invokes_new_health_request", async () => {
    const spy = vi.spyOn(healthClient, "fetchHealth")
      .mockResolvedValue({ status: "backend_unavailable" });
    render(<HealthStatus />);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /retry connection/i })).toBeInTheDocument();
    });
    const callsBefore = spy.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: /retry connection/i }));
    await waitFor(() => {
      expect(spy.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });

  it("retry_control_is_keyboard_operable", async () => {
    vi.spyOn(healthClient, "fetchHealth").mockResolvedValue({ status: "backend_unavailable" });
    const user = userEvent.setup();

    // Enter activates Retry
    const { unmount } = render(<HealthStatus />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /retry connection/i })).toBeInTheDocument()
    );
    const button = screen.getByRole("button", { name: /retry connection/i });
    expect(button.tagName).toBe("BUTTON");
    expect((button as HTMLButtonElement).type).toBe("button");
    button.focus();
    const callsBeforeEnter = vi.mocked(healthClient.fetchHealth).mock.calls.length;
    await user.keyboard("{Enter}");
    await waitFor(() =>
      expect(vi.mocked(healthClient.fetchHealth).mock.calls.length).toBeGreaterThan(callsBeforeEnter)
    );
    unmount();

    // Space activates Retry
    vi.spyOn(healthClient, "fetchHealth").mockResolvedValue({ status: "backend_unavailable" });
    render(<HealthStatus />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /retry connection/i })).toBeInTheDocument()
    );
    screen.getByRole("button", { name: /retry connection/i }).focus();
    const callsBeforeSpace = vi.mocked(healthClient.fetchHealth).mock.calls.length;
    await user.keyboard(" ");
    await waitFor(() =>
      expect(vi.mocked(healthClient.fetchHealth).mock.calls.length).toBeGreaterThan(callsBeforeSpace)
    );
  });
});
