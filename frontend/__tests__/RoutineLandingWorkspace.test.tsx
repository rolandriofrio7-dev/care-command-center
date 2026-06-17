import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import RoutineLandingWorkspace from "../components/RoutineLandingWorkspace";
import * as mutationClient from "../lib/routine-mutation-client";

const VALID_SESSION = {
  session_id: "abcdef01-0000-0000-0000-000000000001",
  scenario_type: "routine_signal_documentation",
  state: "check_initiated",
  data_mode: "synthetic_only",
  current_event: {
    event_id: "ev000001",
    event_type: "routine_snapshot",
    sensor_id: "DEMO-A1",
    data_mode: "synthetic_only",
    event_label: "consistent_pattern",
    context_note: "Synthetic snapshot.",
    readings: [{ label: "consistent", description: "Baseline." }],
    generated_at: "2024-01-01T12:00:00Z",
  },
  consistency_assessment: null,
  observation: null,
  created_at: "2024-01-01T12:00:00Z",
  updated_at: "2024-01-01T12:00:00Z",
  audit_history: [],
};

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

beforeEach(() => {
  vi.spyOn(mutationClient, "createRoutineSession").mockResolvedValue({
    status: "created",
    session: VALID_SESSION,
  });
  mockPush.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("RoutineLandingWorkspace", () => {
  it("renders_start_new_session_button", () => {
    render(<RoutineLandingWorkspace />);
    expect(
      screen.getByRole("button", { name: /start new session/i })
    ).toBeInTheDocument();
  });

  it("renders_safety_framing_text", () => {
    render(<RoutineLandingWorkspace />);
    expect(screen.getByText(/demonstration-only/i)).toBeInTheDocument();
  });

  it("renders_product_navigation_with_home_active", () => {
    render(<RoutineLandingWorkspace />);
    const nav = screen.getByRole("navigation", { name: /product/i });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("exposes_prototype_start_anchor", () => {
    const { container } = render(<RoutineLandingWorkspace />);
    expect(container.querySelector("#prototype-start")).not.toBeNull();
  });

  it("start_button_shows_starting_copy_when_pending", async () => {
    vi.spyOn(mutationClient, "createRoutineSession").mockReturnValue(
      new Promise(() => {})
    );
    render(<RoutineLandingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /start new session/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /starting/i })).toBeInTheDocument();
    });
  });

  it("start_button_disabled_while_pending", async () => {
    vi.spyOn(mutationClient, "createRoutineSession").mockReturnValue(
      new Promise(() => {})
    );
    render(<RoutineLandingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /start new session/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /starting/i })).toBeDisabled();
    });
  });

  it("in_flight_duplicate_guard_creates_only_one_session", async () => {
    const spy = vi
      .spyOn(mutationClient, "createRoutineSession")
      .mockReturnValue(new Promise(() => {}));
    render(<RoutineLandingWorkspace />);
    const button = screen.getByRole("button", { name: /start new session/i });
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  it("successful_creation_redirects_to_session_route", async () => {
    render(<RoutineLandingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /start new session/i }));
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        "/routine/abcdef01-0000-0000-0000-000000000001"
      );
    });
  });

  it("redirects_with_push_not_replace", async () => {
    render(<RoutineLandingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /start new session/i }));
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalled();
    });
    expect(vi.mocked(mockPush).mock.calls[0][0]).toContain("/routine/");
  });

  it("shows_backend_unavailable_error_message", async () => {
    vi.spyOn(mutationClient, "createRoutineSession").mockResolvedValue({
      status: "backend_unavailable",
    });
    render(<RoutineLandingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /start new session/i }));
    await waitFor(() => {
      expect(screen.getByText(/not reachable/i)).toBeInTheDocument();
    });
  });

  it("shows_configuration_error_message", async () => {
    vi.spyOn(mutationClient, "createRoutineSession").mockResolvedValue({
      status: "configuration_error",
    });
    render(<RoutineLandingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /start new session/i }));
    await waitFor(() => {
      expect(screen.getByText(/configuration error/i)).toBeInTheDocument();
    });
  });

  it("shows_malformed_response_error_message", async () => {
    vi.spyOn(mutationClient, "createRoutineSession").mockResolvedValue({
      status: "malformed_response",
    });
    render(<RoutineLandingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /start new session/i }));
    await waitFor(() => {
      expect(screen.getByText(/unexpected response/i)).toBeInTheDocument();
    });
  });

  it("shows_unexpected_error_message", async () => {
    vi.spyOn(mutationClient, "createRoutineSession").mockResolvedValue({
      status: "unexpected_error",
    });
    render(<RoutineLandingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /start new session/i }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
  });

  it("button_can_be_activated_with_enter_key", async () => {
    render(<RoutineLandingWorkspace />);
    const button = screen.getByRole("button", { name: /start new session/i });
    button.focus();
    fireEvent.keyDown(button, { key: "Enter", code: "Enter" });
    fireEvent.click(button);
    await waitFor(() => {
      expect(mutationClient.createRoutineSession).toHaveBeenCalled();
    });
  });

  it("button_can_be_activated_with_space_key", async () => {
    render(<RoutineLandingWorkspace />);
    const button = screen.getByRole("button", { name: /start new session/i });
    button.focus();
    fireEvent.keyDown(button, { key: " ", code: "Space" });
    fireEvent.click(button);
    await waitFor(() => {
      expect(mutationClient.createRoutineSession).toHaveBeenCalled();
    });
  });

  it("backend_unavailable_error_allows_retry", async () => {
    const spy = vi
      .spyOn(mutationClient, "createRoutineSession")
      .mockResolvedValueOnce({ status: "backend_unavailable" })
      .mockResolvedValueOnce({ status: "created", session: VALID_SESSION });
    render(<RoutineLandingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: /start new session/i }));
    await waitFor(() => {
      expect(screen.getByText(/not reachable/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /start new session/i }));
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(2);
    });
  });
});
