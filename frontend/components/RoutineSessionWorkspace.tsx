"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type {
  RoutineSessionViewState,
  RoutineScenarioSession,
  RoutineCarePlanFetchResult,
  RoutineSummaryFetchResult,
  AuditEntry,
} from "../lib/types/routine";
import {
  fetchRoutineSession,
  fetchRoutineCarePlan,
  fetchRoutineSummary,
} from "../lib/routine-client";
import {
  runConsistencyAssessment,
  resolveRoutineSession,
} from "../lib/routine-mutation-client";
import ObservationForm from "./ObservationForm";
import styles from "./RoutineSessionWorkspace.module.css";

const CARE_PLAN_STATES = new Set([
  "consistency_assessed",
  "observation_recorded",
  "resolved",
]);

const SUMMARY_STATES = new Set(["observation_recorded", "resolved"]);

const RECOVERABLE_STATES = new Set([
  "backend_unavailable",
  "malformed_response",
  "session_not_found",
]);

type MutationActionState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "conflict" }
  | { status: "network_uncertainty" }
  | { status: "not_found" };

function formatTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function Timestamp({ iso }: { iso: string }) {
  return <time dateTime={iso}>{formatTimestamp(iso)}</time>;
}

function actorLabel(actor: string): string {
  if (actor === "system") return "IO System";
  if (actor === "caregiver") return "Caregiver";
  return actor;
}

function AuditHistorySection({ entries }: { entries: AuditEntry[] }) {
  return (
    <section aria-labelledby="audit-heading" className={styles.section}>
      <h2 id="audit-heading" className={styles.sectionHeading}>
        Audit History
      </h2>
      {entries.length === 0 ? (
        <p className={styles.emptyState}>No audit entries recorded.</p>
      ) : (
        <ol className={styles.auditList}>
          {entries.map((entry) => (
            <li key={entry.entry_id} className={styles.auditEntry}>
              <div className={styles.auditEventType}>{entry.event_type}</div>
              <dl className={styles.fieldList}>
                <div className={styles.fieldRow}>
                  <dt className={styles.fieldLabel}>Actor</dt>
                  <dd
                    className={`${styles.fieldValue} ${
                      entry.actor === "system"
                        ? styles.actorSystem
                        : styles.actorCaregiver
                    }`}
                  >
                    {actorLabel(entry.actor)}
                  </dd>
                </div>
                <div className={styles.fieldRow}>
                  <dt className={styles.fieldLabel}>Source</dt>
                  <dd className={styles.fieldValue}>
                    {entry.source_description}
                  </dd>
                </div>
                <div className={styles.fieldRow}>
                  <dt className={styles.fieldLabel}>Transition</dt>
                  <dd className={styles.fieldValue}>
                    {entry.from_state === null ? "Session start" : entry.from_state}{" "}
                    → {entry.to_state ?? "—"}
                  </dd>
                </div>
                <div className={styles.fieldRow}>
                  <dt className={styles.fieldLabel}>Occurred</dt>
                  <dd className={styles.fieldValue}>
                    <Timestamp iso={entry.occurred_at} />
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function SessionContent({
  session,
  carePlan,
  summary,
  apiBaseUrl,
  consistencyActionState,
  onRunConsistencyCheck,
  closeActionState,
  onCloseSession,
  onObservationSuccess,
}: {
  session: RoutineScenarioSession;
  carePlan: RoutineCarePlanFetchResult;
  summary: RoutineSummaryFetchResult;
  apiBaseUrl: string | undefined;
  consistencyActionState: MutationActionState;
  onRunConsistencyCheck: () => void;
  closeActionState: MutationActionState;
  onCloseSession: () => void;
  onObservationSuccess: () => Promise<void>;
}) {
  const shortId = session.session_id.slice(0, 8);
  const isConsistencyPending = consistencyActionState.status === "pending";
  const isClosePending = closeActionState.status === "pending";

  return (
    <>
      <section aria-labelledby="session-identity-heading" className={styles.section}>
        <h2 id="session-identity-heading" className={styles.sectionHeading}>
          Session
        </h2>
        <dl className={styles.fieldList}>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Session ID</dt>
            <dd className={styles.fieldValue}>{shortId}</dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>State</dt>
            <dd className={styles.fieldValue}>{session.state}</dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Scenario</dt>
            <dd className={styles.fieldValue}>{session.scenario_type}</dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Data mode</dt>
            <dd className={styles.fieldValue}>{session.data_mode}</dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Created</dt>
            <dd className={styles.fieldValue}>
              <Timestamp iso={session.created_at} />
            </dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Updated</dt>
            <dd className={styles.fieldValue}>
              <Timestamp iso={session.updated_at} />
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="signal-event-heading" className={styles.section}>
        <h2 id="signal-event-heading" className={styles.sectionHeading}>
          Signal Event
        </h2>
        <dl className={styles.fieldList}>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Event label</dt>
            <dd className={styles.fieldValue}>
              {session.current_event.event_label}
            </dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Event type</dt>
            <dd className={styles.fieldValue}>
              {session.current_event.event_type}
            </dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Context note</dt>
            <dd className={styles.fieldValue}>
              {session.current_event.context_note}
            </dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Sensor ID</dt>
            <dd className={styles.fieldValue}>
              {session.current_event.sensor_id}
            </dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Data mode</dt>
            <dd className={styles.fieldValue}>
              {session.current_event.data_mode}
            </dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Generated</dt>
            <dd className={styles.fieldValue}>
              <Timestamp iso={session.current_event.generated_at} />
            </dd>
          </div>
        </dl>
        {session.current_event.readings.length > 0 && (
          <div className={styles.subsection}>
            <h3 className={styles.subheading}>Readings</h3>
            <ol className={styles.readingList}>
              {session.current_event.readings.map((reading, i) => (
                <li key={i} className={styles.readingItem}>
                  <span className={styles.readingLabel}>{reading.label}</span>
                  <span className={styles.readingDesc}>{reading.description}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {session.state === "check_initiated" && (
        <section
          aria-labelledby="consistency-check-action-heading"
          className={styles.section}
        >
          <h2
            id="consistency-check-action-heading"
            className={styles.sectionHeading}
          >
            Run Consistency Check
          </h2>
          {consistencyActionState.status === "conflict" && (
            <p role="status" className={styles.actionMessage}>
              Session state changed since last load. Refreshing...
            </p>
          )}
          {consistencyActionState.status === "network_uncertainty" && (
            <p role="alert" className={styles.actionMessage}>
              The check could not be confirmed. Refresh to see whether it
              completed before trying again.
            </p>
          )}
          {consistencyActionState.status === "not_found" && (
            <p role="alert" className={styles.actionMessage}>
              This demonstration session is no longer available.
            </p>
          )}
          <button
            type="button"
            className={styles.actionButton}
            disabled={isConsistencyPending}
            onClick={onRunConsistencyCheck}
          >
            {isConsistencyPending ? "Running..." : "Run Consistency Check"}
          </button>
        </section>
      )}

      {session.consistency_assessment !== null && (
        <section aria-labelledby="consistency-heading" className={styles.section}>
          <h2 id="consistency-heading" className={styles.sectionHeading}>
            Consistency Check
          </h2>
          <dl className={styles.fieldList}>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Consistency</dt>
              <dd className={styles.fieldValue}>
                {session.consistency_assessment.consistency}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Reason</dt>
              <dd className={styles.fieldValue}>
                {session.consistency_assessment.reason}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Observation prompt</dt>
              <dd className={styles.fieldValue}>
                {session.consistency_assessment.observation_prompt}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Data mode</dt>
              <dd className={styles.fieldValue}>
                {session.consistency_assessment.data_mode}
              </dd>
            </div>
          </dl>
        </section>
      )}

      {session.state === "consistency_assessed" &&
        session.consistency_assessment !== null && (
          <ObservationForm
            apiBaseUrl={apiBaseUrl}
            sessionId={session.session_id}
            observationPrompt={
              session.consistency_assessment.observation_prompt
            }
            onSuccess={onObservationSuccess}
          />
        )}

      {carePlan.status === "care_plan_available" && (
        <section aria-labelledby="careplan-heading" className={styles.section}>
          <h2 id="careplan-heading" className={styles.sectionHeading}>
            Care Plan Reference
          </h2>
          <p className={styles.sourceLabel}>
            {carePlan.data.care_plan_excerpt.source_label}
          </p>
          <dl className={styles.fieldList}>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Title</dt>
              <dd className={styles.fieldValue}>
                {carePlan.data.care_plan_excerpt.title}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Excerpt ID</dt>
              <dd className={styles.fieldValue}>
                {carePlan.data.care_plan_excerpt.excerpt_id}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Version</dt>
              <dd className={styles.fieldValue}>
                {carePlan.data.care_plan_excerpt.version}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Relevant to</dt>
              <dd className={styles.fieldValue}>
                {carePlan.data.care_plan_excerpt.relevant_to}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Data mode</dt>
              <dd className={styles.fieldValue}>
                {carePlan.data.care_plan_excerpt.data_mode}
              </dd>
            </div>
          </dl>
          <div className={styles.subsection}>
            <h3 className={styles.subheading}>Content</h3>
            <p className={styles.careplanText}>
              {carePlan.data.care_plan_excerpt.content}
            </p>
          </div>
        </section>
      )}
      {carePlan.status === "care_plan_unavailable" &&
        CARE_PLAN_STATES.has(session.state) && (
          <section aria-labelledby="careplan-heading" className={styles.section}>
            <h2 id="careplan-heading" className={styles.sectionHeading}>
              Care Plan Reference
            </h2>
            <p className={styles.unavailableMessage}>
              Care plan reference is temporarily unavailable.
            </p>
          </section>
        )}

      {session.observation !== null && (
        <section aria-labelledby="observation-heading" className={styles.section}>
          <h2 id="observation-heading" className={styles.sectionHeading}>
            Caregiver Note
          </h2>
          <dl className={styles.fieldList}>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Attribution</dt>
              <dd className={styles.fieldValue}>Recorded by Caregiver</dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Data mode</dt>
              <dd className={styles.fieldValue}>{session.observation.data_mode}</dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Recorded</dt>
              <dd className={styles.fieldValue}>
                <Timestamp iso={session.observation.recorded_at} />
              </dd>
            </div>
          </dl>
          <blockquote className={styles.observationText}>
            {session.observation.observation_text}
          </blockquote>
        </section>
      )}

      {session.state === "observation_recorded" && (
        <section
          aria-labelledby="close-session-action-heading"
          className={styles.section}
        >
          <h2
            id="close-session-action-heading"
            className={styles.sectionHeading}
          >
            Close Session Record
          </h2>
          {closeActionState.status === "conflict" && (
            <p role="status" className={styles.actionMessage}>
              Session state changed since last load. Refreshing...
            </p>
          )}
          {closeActionState.status === "network_uncertainty" && (
            <p role="alert" className={styles.actionMessage}>
              The action could not be confirmed. Refresh to check whether it
              completed before trying again.
            </p>
          )}
          {closeActionState.status === "not_found" && (
            <p role="alert" className={styles.actionMessage}>
              This demonstration session is no longer available.
            </p>
          )}
          <button
            type="button"
            className={styles.actionButton}
            disabled={isClosePending}
            onClick={onCloseSession}
          >
            {isClosePending ? "Closing..." : "Close Session Record"}
          </button>
        </section>
      )}

      {summary.status === "summary_available" && (
        <section aria-labelledby="summary-heading" className={styles.section}>
          <h2 id="summary-heading" className={styles.sectionHeading}>
            Session Summary
          </h2>
          <dl className={styles.fieldList}>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Signal record</dt>
              <dd className={styles.fieldValue}>
                {summary.data.summary.routine_signal_record}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Consistency assessment</dt>
              <dd className={styles.fieldValue}>
                {summary.data.summary.consistency_assessment}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Caregiver observation</dt>
              <dd className={styles.fieldValue}>
                {summary.data.summary.caregiver_observation.text}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Observation by</dt>
              <dd className={styles.fieldValue}>
                {summary.data.summary.caregiver_observation.attributed_to}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Care plan</dt>
              <dd className={styles.fieldValue}>
                {summary.data.summary.care_plan_reference.title} (
                {summary.data.summary.care_plan_reference.excerpt_id})
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Record note</dt>
              <dd className={styles.fieldValue}>
                {summary.data.summary.record_note}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Data mode</dt>
              <dd className={styles.fieldValue}>
                {summary.data.summary.data_mode}
              </dd>
            </div>
          </dl>
          {summary.data.summary.record_review_points.length > 0 && (
            <div className={styles.subsection}>
              <h3 className={styles.subheading}>Review Points</h3>
              <ul className={styles.reviewPointsList}>
                {summary.data.summary.record_review_points.map((point, i) => (
                  <li key={i} className={styles.reviewPoint}>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
      {summary.status === "summary_unavailable" &&
        SUMMARY_STATES.has(session.state) && (
          <section aria-labelledby="summary-heading" className={styles.section}>
            <h2 id="summary-heading" className={styles.sectionHeading}>
              Session Summary
            </h2>
            <p className={styles.unavailableMessage}>
              Session summary is temporarily unavailable.
            </p>
          </section>
        )}

      <AuditHistorySection entries={session.audit_history} />
    </>
  );
}

async function resolveSessionState(
  apiBaseUrl: string | undefined,
  sessionId: string
): Promise<RoutineSessionViewState> {
  const sessionResult = await fetchRoutineSession(apiBaseUrl, sessionId);

  if (
    sessionResult.status === "backend_unavailable" ||
    sessionResult.status === "session_not_found" ||
    sessionResult.status === "malformed_response" ||
    sessionResult.status === "configuration_error"
  ) {
    return { status: sessionResult.status };
  }

  const { session } = sessionResult;
  const needsCarePlan = CARE_PLAN_STATES.has(session.state);
  const needsSummary = SUMMARY_STATES.has(session.state);

  const [carePlan, summary] = await Promise.all([
    needsCarePlan
      ? fetchRoutineCarePlan(apiBaseUrl, sessionId)
      : Promise.resolve<RoutineCarePlanFetchResult>({
          status: "care_plan_unavailable",
        }),
    needsSummary
      ? fetchRoutineSummary(apiBaseUrl, sessionId)
      : Promise.resolve<RoutineSummaryFetchResult>({
          status: "summary_unavailable",
        }),
  ]);

  return { status: "session_found", session, carePlan, summary };
}

export default function RoutineSessionWorkspace({
  sessionId,
}: {
  sessionId: string;
}) {
  const [viewState, setViewState] = useState<RoutineSessionViewState>({
    status: "loading",
  });
  const [consistencyActionState, setConsistencyActionState] =
    useState<MutationActionState>({ status: "idle" });
  const [closeActionState, setCloseActionState] =
    useState<MutationActionState>({ status: "idle" });
  const isConsistencyInFlight = useRef(false);
  const isCloseInFlight = useRef(false);

  const apiBaseUrl = process.env["NEXT_PUBLIC_API_BASE_URL"];

  const performLoad = useCallback(
    () => resolveSessionState(apiBaseUrl, sessionId),
    [apiBaseUrl, sessionId]
  );

  useEffect(() => {
    void performLoad().then(setViewState);
  }, [performLoad]);

  const handleRetry = useCallback(() => {
    setViewState({ status: "loading" });
    void performLoad().then(setViewState);
  }, [performLoad]);

  const handleMutationRefresh = useCallback(() => {
    setConsistencyActionState({ status: "idle" });
    setCloseActionState({ status: "idle" });
    setViewState({ status: "loading" });
    void performLoad().then(setViewState);
  }, [performLoad]);

  const handleRunConsistencyCheck = useCallback(async () => {
    if (isConsistencyInFlight.current) return;
    isConsistencyInFlight.current = true;
    setConsistencyActionState({ status: "pending" });

    const result = await runConsistencyAssessment(apiBaseUrl, sessionId);

    if (result.status === "success") {
      isConsistencyInFlight.current = false;
      handleMutationRefresh();
      return;
    }

    if (result.status === "conflict") {
      isConsistencyInFlight.current = false;
      setConsistencyActionState({ status: "conflict" });
      handleMutationRefresh();
      return;
    }

    isConsistencyInFlight.current = false;

    if (result.status === "backend_unavailable") {
      setConsistencyActionState({ status: "network_uncertainty" });
      return;
    }

    if (result.status === "session_not_found") {
      setConsistencyActionState({ status: "not_found" });
      return;
    }

    setConsistencyActionState({ status: "idle" });
  }, [apiBaseUrl, sessionId, handleMutationRefresh]);

  const handleCloseSession = useCallback(async () => {
    if (isCloseInFlight.current) return;
    isCloseInFlight.current = true;
    setCloseActionState({ status: "pending" });

    const result = await resolveRoutineSession(apiBaseUrl, sessionId);

    if (result.status === "success") {
      isCloseInFlight.current = false;
      handleMutationRefresh();
      return;
    }

    if (result.status === "conflict") {
      isCloseInFlight.current = false;
      setCloseActionState({ status: "conflict" });
      handleMutationRefresh();
      return;
    }

    isCloseInFlight.current = false;

    if (result.status === "backend_unavailable") {
      setCloseActionState({ status: "network_uncertainty" });
      return;
    }

    if (result.status === "session_not_found") {
      setCloseActionState({ status: "not_found" });
      return;
    }

    setCloseActionState({ status: "idle" });
  }, [apiBaseUrl, sessionId, handleMutationRefresh]);

  const handleObservationSuccess = useCallback(async () => {
    handleMutationRefresh();
  }, [handleMutationRefresh]);

  const isRecoverable = RECOVERABLE_STATES.has(viewState.status);

  return (
    <section aria-label="Session workspace" className={styles.workspace}>
      <div role="status" aria-live="polite" aria-atomic="true">
        {viewState.status === "loading" && (
          <p className={styles.statusMessage}>Loading session...</p>
        )}
        {viewState.status === "backend_unavailable" && (
          <p className={styles.statusMessage}>
            Demonstration backend is not reachable. Check that the server is
            running.
          </p>
        )}
        {viewState.status === "session_not_found" && (
          <p className={styles.statusMessage}>
            This synthetic demonstration session is no longer available. The
            local server may have restarted.
          </p>
        )}
        {viewState.status === "malformed_response" && (
          <p className={styles.statusMessage}>
            The backend returned an unexpected response format.
          </p>
        )}
        {viewState.status === "configuration_error" && (
          <p className={styles.statusMessage}>
            Configuration error: NEXT_PUBLIC_API_BASE_URL is missing or invalid.
            Restart the frontend with a valid value to resolve this.
          </p>
        )}
      </div>

      {isRecoverable && (
        <button
          type="button"
          className={styles.retryButton}
          onClick={handleRetry}
          aria-label="Retry connection to demonstration system"
        >
          Retry connection
        </button>
      )}

      {viewState.status === "session_found" && (
        <SessionContent
          session={viewState.session}
          carePlan={viewState.carePlan}
          summary={viewState.summary}
          apiBaseUrl={apiBaseUrl}
          consistencyActionState={consistencyActionState}
          onRunConsistencyCheck={handleRunConsistencyCheck}
          closeActionState={closeActionState}
          onCloseSession={handleCloseSession}
          onObservationSuccess={handleObservationSuccess}
        />
      )}
    </section>
  );
}
