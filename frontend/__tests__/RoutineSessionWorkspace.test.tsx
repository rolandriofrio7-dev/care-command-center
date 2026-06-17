import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import RoutineSessionWorkspace from "../components/RoutineSessionWorkspace";
import * as routineClient from "../lib/routine-client";
import * as mutationClient from "../lib/routine-mutation-client";

const SESSION_ID = "abcdef01-0000-0000-0000-000000000001";

const VALID_EVENT = {
  event_id: "ev000001-0000-0000-0000-000000000001",
  event_type: "routine_snapshot",
  sensor_id: "DEMO-SENSOR-A1",
  data_mode: "synthetic_only",
  event_label: "consistent_pattern",
  context_note: "Synthetic routine demonstration snapshot.",
  readings: [{ label: "consistent", description: "Baseline." }],
  generated_at: "2024-01-01T12:00:00Z",
};

const VALID_CONSISTENCY = {
  consistency: "consistent",
  reason: "Every synthetic reading used the approved pattern.",
  observation_prompt: "Add a caregiver observation to continue.",
  data_mode: "synthetic_only",
};

const VALID_OBSERVATION = {
  observation_id: "ob000001-0000-0000-0000-000000000001",
  session_id: SESSION_ID,
  observation_text: "Caregiver noted stable pattern.",
  attributed_to: "caregiver",
  recorded_at: "2024-01-01T12:05:00Z",
  data_mode: "synthetic_only",
};

const AUDIT_SYSTEM = {
  entry_id: "ae000001-0000-0000-0000-000000000001",
  session_id: SESSION_ID,
  event_type: "routine_session_created",
  actor: "system" as const,
  source_description: "scenario_engine",
  from_state: null,
  to_state: "check_initiated",
  occurred_at: "2024-01-01T12:00:00Z",
};

const AUDIT_CAREGIVER = {
  entry_id: "ae000002-0000-0000-0000-000000000002",
  session_id: SESSION_ID,
  event_type: "observation_recorded",
  actor: "caregiver" as const,
  source_description: "caregiver_input",
  from_state: "consistency_assessed",
  to_state: "observation_recorded",
  occurred_at: "2024-01-01T12:05:00Z",
};

const SESSION_CHECK_INITIATED = {
  session_id: SESSION_ID,
  scenario_type: "routine_signal_documentation",
  state: "check_initiated",
  data_mode: "synthetic_only",
  current_event: VALID_EVENT,
  consistency_assessment: null,
  observation: null,
  created_at: "2024-01-01T12:00:00Z",
  updated_at: "2024-01-01T12:00:00Z",
  audit_history: [AUDIT_SYSTEM],
};

const SESSION_CONSISTENCY_ASSESSED = {
  ...SESSION_CHECK_INITIATED,
  state: "consistency_assessed",
  consistency_assessment: VALID_CONSISTENCY,
  audit_history: [
    AUDIT_SYSTEM,
    {
      entry_id: "ae000002-0000-0000-0000-000000000002",
      session_id: SESSION_ID,
      event_type: "signal_consistency_assessed",
      actor: "system" as const,
      source_description: "deterministic_rule",
      from_state: "check_initiated",
      to_state: "consistency_assessed",
      occurred_at: "2024-01-01T12:02:00Z",
    },
  ],
};

const SESSION_OBSERVATION_RECORDED = {
  ...SESSION_CONSISTENCY_ASSESSED,
  state: "observation_recorded",
  observation: VALID_OBSERVATION,
  audit_history: [...SESSION_CONSISTENCY_ASSESSED.audit_history, AUDIT_CAREGIVER],
};

const CARE_PLAN_RESPONSE = {
  session_id: SESSION_ID,
  state: "consistency_assessed",
  data_mode: "synthetic_only",
  care_plan_excerpt: {
    excerpt_id: "DEMO-CP-ROUTINE-001",
    version: "DEMO-V1",
    title: "Routine Monitoring — Demonstration Excerpt",
    content: "Synthetic care-plan content for demonstration.",
    source_label: "SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED",
    relevant_to: "routine_signal_documentation",
    data_mode: "synthetic_only",
  },
};

const SUMMARY_RESPONSE = {
  session_id: SESSION_ID,
  state: "observation_recorded",
  data_mode: "synthetic_only",
  summary: {
    summary_id: "su000001-0000-0000-0000-000000000001",
    session_id: SESSION_ID,
    routine_signal_record: "A synthetic routine snapshot was recorded.",
    consistency_assessment: "Every reading used the approved pattern.",
    caregiver_observation: {
      text: "Caregiver noted stable pattern.",
      attributed_to: "caregiver",
    },
    care_plan_reference: {
      excerpt_id: "DEMO-CP-ROUTINE-001",
      version: "DEMO-V1",
      title: "Routine Monitoring — Demonstration Excerpt",
      source_label: "SYNTHETIC DEMONSTRATION CARE-PLAN TEXT — NOT CLINICIAN-AUTHORED",
    },
    record_review_points: ["Approximate time is in the record.", "Synthetic context is attached."],
    record_note: "This summary organizes synthetic demonstration information.",
    data_mode: "synthetic_only",
    generated_at: "2024-01-01T12:10:00Z",
  },
};

const PROHIBITED = [
  "diagnosis",
  "diagnose",
  "abnormal",
  "emergency",
  "urgent",
  "critical",
  "danger",
  "unsafe",
  "treatment",
  "medication",
  "recommend",
];

beforeEach(() => {
  vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
    status: "session_found",
    session: SESSION_CHECK_INITIATED,
  });
  vi.spyOn(routineClient, "fetchRoutineCarePlan").mockResolvedValue({
    status: "care_plan_unavailable",
  });
  vi.spyOn(routineClient, "fetchRoutineSummary").mockResolvedValue({
    status: "summary_unavailable",
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("RoutineSessionWorkspace", () => {
  it("renders_loading_state_initially", () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockReturnValue(
      new Promise(() => {})
    );
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    expect(screen.getByText(/loading session/i)).toBeInTheDocument();
  });

  it("renders_session_found_state_after_data_loaded", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText(/session/i)).toBeInTheDocument();
    });
  });

  it("renders_backend_unavailable_state", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "backend_unavailable",
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText(/not reachable/i)).toBeInTheDocument();
    });
  });

  it("renders_session_not_found_state", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_not_found",
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText(/no longer available/i)).toBeInTheDocument();
    });
  });

  it("renders_malformed_response_state", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "malformed_response",
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText(/unexpected response format/i)).toBeInTheDocument();
    });
  });

  it("renders_configuration_error_state", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "configuration_error",
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText(/configuration error/i)).toBeInTheDocument();
    });
  });

  it("displays_short_session_id_with_full_id_in_technical_disclosure", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      // Short ID is the primary, always-visible identifier in the record strip.
      expect(screen.getByText("abcdef01")).toBeInTheDocument();
    });
    // Full session ID remains accessible via the Technical details disclosure
    // (not relying on a title attribute), per the reconciliation requirement.
    const fullId = screen.getByText(SESSION_ID);
    expect(fullId).toBeInTheDocument();
    expect(fullId.closest("details")).not.toBeNull();
  });

  it("displays_session_state", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("check_initiated")).toBeInTheDocument();
    });
  });

  it("displays_signal_event_label", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("consistent_pattern")).toBeInTheDocument();
    });
  });

  it("displays_signal_event_readings", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("Baseline.")).toBeInTheDocument();
    });
  });

  it("consistency_assessment_section_hidden_when_null", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("check_initiated")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("heading", { name: "Consistency Check" })
    ).toBeNull();
  });

  it("consistency_assessment_section_visible_when_present", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_found",
      session: SESSION_CONSISTENCY_ASSESSED,
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /consistency check/i })
      ).toBeInTheDocument();
    });
  });

  it("observation_section_hidden_when_null", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("check_initiated")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("heading", { name: /caregiver note/i })
    ).toBeNull();
  });

  it("observation_section_visible_when_present", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_found",
      session: SESSION_OBSERVATION_RECORDED,
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /caregiver note/i })
      ).toBeInTheDocument();
    });
  });

  it("observation_attributes_to_caregiver", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_found",
      session: SESSION_OBSERVATION_RECORDED,
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("Recorded by Caregiver")).toBeInTheDocument();
    });
  });

  it("care_plan_section_visible_when_care_plan_available", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_found",
      session: SESSION_CONSISTENCY_ASSESSED,
    });
    vi.spyOn(routineClient, "fetchRoutineCarePlan").mockResolvedValue({
      status: "care_plan_available",
      data: CARE_PLAN_RESPONSE,
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /care plan reference/i })
      ).toBeInTheDocument();
    });
    expect(screen.getByText("DEMO-CP-ROUTINE-001")).toBeInTheDocument();
  });

  it("care_plan_section_hidden_when_check_initiated", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("check_initiated")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("heading", { name: /care plan reference/i })
    ).toBeNull();
  });

  it("summary_section_visible_when_summary_available", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_found",
      session: SESSION_OBSERVATION_RECORDED,
    });
    vi.spyOn(routineClient, "fetchRoutineSummary").mockResolvedValue({
      status: "summary_available",
      data: SUMMARY_RESPONSE,
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /session summary/i })
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText("A synthetic routine snapshot was recorded.")
    ).toBeInTheDocument();
  });

  it("summary_section_hidden_when_check_initiated", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("check_initiated")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("heading", { name: /session summary/i })
    ).toBeNull();
  });

  it("audit_history_section_always_visible", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /audit history/i })
      ).toBeInTheDocument();
    });
  });

  it("from_state_null_displays_session_start_in_audit", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText(/session start/i)).toBeInTheDocument();
    });
  });

  it("system_actor_label_displayed_as_io_system", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("IO System")).toBeInTheDocument();
    });
  });

  it("caregiver_actor_label_displayed_as_caregiver", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_found",
      session: SESSION_OBSERVATION_RECORDED,
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      const caregiverCells = screen.getAllByText("Caregiver");
      expect(caregiverCells.length).toBeGreaterThan(0);
    });
  });

  it("shows_retry_button_for_backend_unavailable_state", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "backend_unavailable",
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /retry connection/i })
      ).toBeInTheDocument();
    });
  });

  it("shows_retry_button_for_malformed_response_state", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "malformed_response",
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /retry connection/i })
      ).toBeInTheDocument();
    });
  });

  it("shows_retry_button_for_session_not_found_state", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_not_found",
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /retry connection/i })
      ).toBeInTheDocument();
    });
  });

  it("does_not_show_retry_button_for_configuration_error_state", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "configuration_error",
    });
    const { container } = render(
      <RoutineSessionWorkspace sessionId={SESSION_ID} />
    );
    await waitFor(() => {
      expect(screen.getByText(/configuration error/i)).toBeInTheDocument();
    });
    expect(container.querySelector("button")).toBeNull();
  });

  it("retry_invokes_new_session_fetch", async () => {
    const spy = vi
      .spyOn(routineClient, "fetchRoutineSession")
      .mockResolvedValue({ status: "backend_unavailable" });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /retry connection/i })
      ).toBeInTheDocument();
    });
    const callsBefore = spy.mock.calls.length;
    fireEvent.click(
      screen.getByRole("button", { name: /retry connection/i })
    );
    await waitFor(() => {
      expect(spy.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });

  it("contains_no_prohibited_frontend_authored_language", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("check_initiated")).toBeInTheDocument();
    });
    const content = document.body.textContent?.toLowerCase() ?? "";
    for (const term of PROHIBITED) {
      expect(content, `Prohibited term found: "${term}"`).not.toContain(term);
    }
  });

  it("consistency_check_button_visible_when_check_initiated", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /run consistency check/i })
      ).toBeInTheDocument();
    });
  });

  it("consistency_check_button_hidden_when_consistency_assessed", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_found",
      session: SESSION_CONSISTENCY_ASSESSED,
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("consistency_assessed")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: /run consistency check/i })
    ).toBeNull();
  });

  it("consistency_check_button_shows_pending_while_posting", async () => {
    vi.spyOn(mutationClient, "runConsistencyAssessment").mockReturnValue(
      new Promise(() => {})
    );
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /run consistency check/i })
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /run consistency check/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /running/i })).toBeDisabled();
    });
  });

  it("consistency_check_success_triggers_session_refetch", async () => {
    const fetchSpy = vi
      .spyOn(routineClient, "fetchRoutineSession")
      .mockResolvedValue({ status: "session_found", session: SESSION_CHECK_INITIATED });
    vi.spyOn(mutationClient, "runConsistencyAssessment").mockResolvedValue({
      status: "success",
      data: {
        session_id: SESSION_ID,
        state: "consistency_assessed",
        data_mode: "synthetic_only",
        consistency_assessment: VALID_CONSISTENCY,
      },
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /run consistency check/i })
      ).toBeInTheDocument();
    });
    const callsBefore = fetchSpy.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: /run consistency check/i }));
    await waitFor(() => {
      expect(fetchSpy.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });

  it("consistency_check_conflict_triggers_session_refetch", async () => {
    const fetchSpy = vi
      .spyOn(routineClient, "fetchRoutineSession")
      .mockResolvedValue({ status: "session_found", session: SESSION_CHECK_INITIATED });
    vi.spyOn(mutationClient, "runConsistencyAssessment").mockResolvedValue({
      status: "conflict",
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /run consistency check/i })
      ).toBeInTheDocument();
    });
    const callsBefore = fetchSpy.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: /run consistency check/i }));
    await waitFor(() => {
      expect(fetchSpy.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });

  it("close_session_button_visible_when_observation_recorded", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_found",
      session: SESSION_OBSERVATION_RECORDED,
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /close session record/i })
      ).toBeInTheDocument();
    });
  });

  it("close_session_button_hidden_when_check_initiated", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("check_initiated")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: /close session record/i })
    ).toBeNull();
  });

  it("close_session_button_shows_pending_while_posting", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_found",
      session: SESSION_OBSERVATION_RECORDED,
    });
    vi.spyOn(mutationClient, "resolveRoutineSession").mockReturnValue(
      new Promise(() => {})
    );
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /close session record/i })
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /close session record/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /closing/i })).toBeDisabled();
    });
  });

  it("close_session_success_triggers_session_refetch", async () => {
    const fetchSpy = vi
      .spyOn(routineClient, "fetchRoutineSession")
      .mockResolvedValue({ status: "session_found", session: SESSION_OBSERVATION_RECORDED });
    vi.spyOn(mutationClient, "resolveRoutineSession").mockResolvedValue({
      status: "success",
      data: {
        session_id: SESSION_ID,
        state: "resolved",
        data_mode: "synthetic_only",
        resolved_at: "2024-01-01T12:15:00Z",
      },
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /close session record/i })
      ).toBeInTheDocument();
    });
    const callsBefore = fetchSpy.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: /close session record/i }));
    await waitFor(() => {
      expect(fetchSpy.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });

  it("observation_form_visible_when_consistency_assessed", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_found",
      session: SESSION_CONSISTENCY_ASSESSED,
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /record caregiver observation/i })
      ).toBeInTheDocument();
    });
  });

  it("displays_human_facing_state_label", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("Ready for consistency check")).toBeInTheDocument();
    });
  });

  it("renders_technical_details_disclosure_with_raw_values", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(screen.getByText("Technical details")).toBeInTheDocument();
    });
    // Raw backend values live inside the disclosure rather than as primary copy.
    expect(screen.getByText("check_initiated").closest("details")).not.toBeNull();
    expect(screen.getByText("consistent_pattern").closest("details")).not.toBeNull();
  });

  it("does_not_duplicate_consistency_action", async () => {
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /run consistency check/i })
      ).toBeInTheDocument();
    });
    expect(
      screen.getAllByRole("button", { name: /run consistency check/i })
    ).toHaveLength(1);
  });

  it("does_not_duplicate_close_action_when_observation_recorded", async () => {
    vi.spyOn(routineClient, "fetchRoutineSession").mockResolvedValue({
      status: "session_found",
      session: SESSION_OBSERVATION_RECORDED,
    });
    render(<RoutineSessionWorkspace sessionId={SESSION_ID} />);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /close session record/i })
      ).toBeInTheDocument();
    });
    expect(
      screen.getAllByRole("button", { name: /close session record/i })
    ).toHaveLength(1);
  });
});
