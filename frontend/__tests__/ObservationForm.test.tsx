import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import ObservationForm from "../components/ObservationForm";
import * as mutationClient from "../lib/routine-mutation-client";

const SESSION_ID = "abcdef01-0000-0000-0000-000000000001";
const OBSERVATION_PROMPT = "Describe any caregiver observations for this demonstration session.";

const VALID_OBSERVATION_RESPONSE = {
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

const defaultProps = {
  apiBaseUrl: "http://localhost:8000",
  sessionId: SESSION_ID,
  observationPrompt: OBSERVATION_PROMPT,
  onSuccess: vi.fn().mockResolvedValue(undefined),
};

function typeInTextarea(value: string) {
  fireEvent.change(screen.getByRole("textbox"), { target: { value } });
}

beforeEach(() => {
  vi.spyOn(mutationClient, "recordRoutineObservation").mockResolvedValue({
    status: "created",
    data: VALID_OBSERVATION_RESPONSE,
  });
  defaultProps.onSuccess = vi.fn().mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ObservationForm", () => {
  it("renders_with_expected_form_elements", () => {
    render(<ObservationForm {...defaultProps} />);
    expect(screen.getByRole("heading", { name: /record caregiver observation/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /record observation/i })).toBeInTheDocument();
  });

  it("explicit_label_associates_with_textarea_via_id", () => {
    render(<ObservationForm {...defaultProps} />);
    const textarea = screen.getByRole("textbox");
    expect(textarea).toBeInTheDocument();
    expect(textarea.id).toBeTruthy();
    const label = document.querySelector(`label[for="${textarea.id}"]`);
    expect(label).not.toBeNull();
    expect(label?.textContent).toMatch(/caregiver observation/i);
  });

  it("renders_backend_observation_prompt_as_helper_text", () => {
    render(<ObservationForm {...defaultProps} />);
    expect(screen.getByText(OBSERVATION_PROMPT)).toBeInTheDocument();
  });

  it("live_character_count_updates_on_input", () => {
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea("Hello");
    expect(screen.getByText(/5 \/ 1000 characters/i)).toBeInTheDocument();
  });

  it("shows_empty_text_validation_error", async () => {
    render(<ObservationForm {...defaultProps} />);
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(screen.getByText(/observation text is required/i)).toBeInTheDocument();
    });
    expect(mutationClient.recordRoutineObservation).not.toHaveBeenCalled();
  });

  it("shows_whitespace_only_validation_error", async () => {
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea("   ");
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(screen.getByText(/must not be empty or whitespace only/i)).toBeInTheDocument();
    });
    expect(mutationClient.recordRoutineObservation).not.toHaveBeenCalled();
  });

  it("shows_text_too_long_validation_error", async () => {
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea("a".repeat(1001));
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(screen.getByText(/must not exceed 1000 characters/i)).toBeInTheDocument();
    });
    expect(mutationClient.recordRoutineObservation).not.toHaveBeenCalled();
  });

  it("sets_aria_invalid_on_textarea_when_validation_fails", async () => {
    render(<ObservationForm {...defaultProps} />);
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
    });
  });

  it("does_not_post_when_client_validation_fails", async () => {
    render(<ObservationForm {...defaultProps} />);
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(screen.getByText(/observation text is required/i)).toBeInTheDocument();
    });
    expect(mutationClient.recordRoutineObservation).not.toHaveBeenCalled();
  });

  it("posts_exact_caregiver_text_to_endpoint", async () => {
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea("My caregiver observation text.");
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(mutationClient.recordRoutineObservation).toHaveBeenCalledWith(
        "http://localhost:8000",
        SESSION_ID,
        "My caregiver observation text."
      );
    });
  });

  it("shows_saving_copy_and_disables_button_when_pending", async () => {
    vi.spyOn(mutationClient, "recordRoutineObservation").mockReturnValue(
      new Promise(() => {})
    );
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea("Some observation.");
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
    });
  });

  it("in_flight_guard_prevents_duplicate_post", async () => {
    const spy = vi
      .spyOn(mutationClient, "recordRoutineObservation")
      .mockReturnValue(new Promise(() => {}));
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea("Some observation.");
    const submitBtn = screen.getByRole("button", { name: /record observation/i });
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  it("shows_error_message_for_422_response", async () => {
    vi.spyOn(mutationClient, "recordRoutineObservation").mockResolvedValue({
      status: "validation_error",
      message:
        "Observation text must not be empty and must not exceed 1000 characters after trimming.",
    });
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea("Some text.");
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(screen.getByText(/must not exceed 1000 characters/i)).toBeInTheDocument();
    });
  });

  it("shows_conflict_message_on_409_and_calls_refetch", async () => {
    vi.spyOn(mutationClient, "recordRoutineObservation").mockResolvedValue({
      status: "conflict",
    });
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea("Some text.");
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(screen.getByText(/session state has changed/i)).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(defaultProps.onSuccess).toHaveBeenCalled();
    });
  });

  it("shows_not_found_message_on_404", async () => {
    vi.spyOn(mutationClient, "recordRoutineObservation").mockResolvedValue({
      status: "session_not_found",
    });
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea("Some text.");
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(screen.getByText(/no longer available/i)).toBeInTheDocument();
    });
  });

  it("shows_network_uncertainty_message_on_backend_unavailable", async () => {
    vi.spyOn(mutationClient, "recordRoutineObservation").mockResolvedValue({
      status: "backend_unavailable",
    });
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea("Some text.");
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(screen.getByText(/could not be confirmed/i)).toBeInTheDocument();
    });
  });

  it("calls_on_success_callback_after_successful_post", async () => {
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea("Caregiver observation.");
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(defaultProps.onSuccess).toHaveBeenCalledOnce();
    });
  });

  it("caregiver_text_sent_verbatim_without_modification", async () => {
    const distinctText = "Exactly this caregiver text — unchanged.";
    render(<ObservationForm {...defaultProps} />);
    typeInTextarea(distinctText);
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(mutationClient.recordRoutineObservation).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        distinctText
      );
    });
  });

  it("character_count_visible_and_accessible", () => {
    render(<ObservationForm {...defaultProps} />);
    expect(screen.getByText(/0 \/ 1000 characters/i)).toBeInTheDocument();
  });

  it("validation_error_clears_aria_invalid_after_correction", async () => {
    render(<ObservationForm {...defaultProps} />);
    fireEvent.click(screen.getByRole("button", { name: /record observation/i }));
    await waitFor(() => {
      expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
    });
    typeInTextarea("Now there is text.");
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid", "true");
  });
});
