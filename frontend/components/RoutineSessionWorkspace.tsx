"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import type {
  RoutineSessionViewState,
  RoutineScenarioSession,
  RoutineCarePlanFetchResult,
  RoutineSummaryFetchResult,
  RoutineReading,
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

// ---- Presentation-only mappings. Raw backend values are never changed and
// remain available in the Technical details disclosure. Unknown values fall
// back to a humanized form so the UI is never blank. ----

function humanize(raw: string): string {
  const spaced = raw.replace(/_/g, " ").trim();
  return spaced.length === 0 ? raw : spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function workflowLabel(state: string): string {
  switch (state) {
    case "check_initiated":
      return "Ready for consistency check";
    case "consistency_assessed":
      return "Ready for caregiver observation";
    case "observation_recorded":
      return "Ready for review and closure";
    case "resolved":
      return "Session record closed";
    default:
      return humanize(state);
  }
}

function eventTitle(label: string): string {
  switch (label) {
    case "consistent_pattern":
      return "Stable demonstration pattern";
    case "routine_snapshot":
      return "Routine signal snapshot";
    default:
      return humanize(label);
  }
}

function dataModeLabel(mode: string): string {
  return mode === "synthetic_only" ? "Synthetic only" : humanize(mode);
}

function auditActionLabel(eventType: string): string {
  switch (eventType) {
    case "routine_session_created":
      return "Session created";
    case "signal_consistency_assessed":
      return "Consistency check completed";
    case "observation_recorded":
      return "Observation recorded";
    case "routine_session_resolved":
      return "Session record closed";
    default:
      return humanize(eventType);
  }
}

function readingSummary(readings: RoutineReading[]): string {
  const count = readings.length;
  if (count === 0) return "No demonstration readings recorded.";
  const noun = count === 1 ? "reading" : "readings";
  const allSame = readings.every((r) => r.label === readings[0].label);
  if (allSame) {
    return `${count} demonstration ${noun} labeled ${readings[0].label}.`;
  }
  return `${count} demonstration ${noun}.`;
}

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
    <section aria-labelledby="audit-heading" className={styles.card}>
      <p className={styles.eyebrow}>Audit History &amp; Provenance</p>
      <h2 id="audit-heading" className={styles.sectionHeading}>
        Audit History
      </h2>
      {entries.length === 0 ? (
        <p className={styles.emptyState}>No audit entries recorded.</p>
      ) : (
        <ol className={styles.auditList}>
          {entries.map((entry) => (
            <li key={entry.entry_id} className={styles.auditEntry}>
              <span
                className={`${styles.auditNode} ${
                  entry.actor === "system"
                    ? styles.auditNodeSystem
                    : styles.auditNodeCaregiver
                }`}
                aria-hidden="true"
              />
              <div className={styles.auditBody}>
                <div className={styles.auditTopRow}>
                  <span
                    className={`${styles.auditActor} ${
                      entry.actor === "system"
                        ? styles.actorSystem
                        : styles.actorCaregiver
                    }`}
                  >
                    {actorLabel(entry.actor)}
                  </span>
                  <span className={styles.auditTime}>
                    <Timestamp iso={entry.occurred_at} />
                  </span>
                </div>
                <p className={styles.auditAction}>{auditActionLabel(entry.event_type)}</p>
                <dl className={styles.fieldList}>
                  <div className={styles.fieldRow}>
                    <dt className={styles.fieldLabel}>Event ID</dt>
                    <dd className={styles.fieldValue}>{entry.event_type}</dd>
                  </div>
                  <div className={styles.fieldRow}>
                    <dt className={styles.fieldLabel}>Source</dt>
                    <dd className={styles.fieldValue}>{entry.source_description}</dd>
                  </div>
                  <div className={styles.fieldRow}>
                    <dt className={styles.fieldLabel}>Transition</dt>
                    <dd className={styles.fieldValue}>
                      {entry.from_state === null ? "Session start" : entry.from_state}{" "}
                      → {entry.to_state ?? "—"}
                    </dd>
                  </div>
                </dl>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function SignalEventCard({
  session,
  consistencyActionState,
  onRunConsistencyCheck,
}: {
  session: RoutineScenarioSession;
  consistencyActionState: MutationActionState;
  onRunConsistencyCheck: () => void;
}) {
  const ev = session.current_event;
  const isConsistencyPending = consistencyActionState.status === "pending";
  const assessed = session.consistency_assessment;

  return (
    <section aria-labelledby="signal-event-heading" className={styles.eventCard}>
      <div className={styles.cardHeader}>
        <h2 id="signal-event-heading" className={styles.eyebrow}>
          Signal Event
        </h2>
        <span className={styles.cardHeaderMeta}>
          <Timestamp iso={ev.generated_at} />
        </span>
      </div>

      <p className={styles.eventTitle}>{eventTitle(ev.event_label)}</p>
      <p className={styles.eventNote}>{ev.context_note}</p>
      <p className={styles.readingSummary}>{readingSummary(ev.readings)}</p>

      <details className={styles.technical}>
        <summary className={styles.technicalSummary}>Technical details</summary>
        <dl className={styles.fieldList}>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Event label</dt>
            <dd className={styles.fieldValue}>{ev.event_label}</dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Event type</dt>
            <dd className={styles.fieldValue}>{ev.event_type}</dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Sensor ID</dt>
            <dd className={styles.fieldValue}>{ev.sensor_id}</dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Data mode</dt>
            <dd className={styles.fieldValue}>{ev.data_mode}</dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Scenario</dt>
            <dd className={styles.fieldValue}>{session.scenario_type}</dd>
          </div>
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Workflow state</dt>
            <dd className={styles.fieldValue}>{session.state}</dd>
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
          <div className={styles.fieldRow}>
            <dt className={styles.fieldLabel}>Full session ID</dt>
            <dd className={styles.fieldValue}>{session.session_id}</dd>
          </div>
        </dl>
        {ev.readings.length > 0 && (
          <div className={styles.subsection}>
            <h3 className={styles.subheading}>Readings</h3>
            <ol className={styles.readingList}>
              {ev.readings.map((reading, i) => (
                <li key={i} className={styles.readingItem}>
                  <span className={styles.readingLabel}>{reading.label}</span>
                  <span className={styles.readingDesc}>{reading.description}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </details>

      <div className={styles.consistencyRegion}>
        {assessed !== null ? (
          <>
            <p className={styles.eyebrow}>Deterministic Check</p>
            <h3 id="consistency-heading" className={styles.consistencyHeading}>
              Consistency Check
            </h3>
            <dl className={styles.fieldList}>
              <div className={styles.fieldRow}>
                <dt className={styles.fieldLabel}>Consistency</dt>
                <dd className={styles.fieldValue}>{assessed.consistency}</dd>
              </div>
              <div className={styles.fieldRow}>
                <dt className={styles.fieldLabel}>Reason</dt>
                <dd className={styles.fieldValue}>{assessed.reason}</dd>
              </div>
              <div className={styles.fieldRow}>
                <dt className={styles.fieldLabel}>Observation prompt</dt>
                <dd className={styles.fieldValue}>{assessed.observation_prompt}</dd>
              </div>
              <div className={styles.fieldRow}>
                <dt className={styles.fieldLabel}>Data mode</dt>
                <dd className={styles.fieldValue}>{dataModeLabel(assessed.data_mode)}</dd>
              </div>
            </dl>
          </>
        ) : session.state === "check_initiated" ? (
          <>
            <p className={styles.eyebrow}>Signal Consistency</p>
            <h3 className={styles.consistencyHeading}>Not checked yet</h3>
            <p className={styles.explanationText}>
              Run the deterministic synthetic-only check to produce a reviewable consistency
              result.
            </p>
            {consistencyActionState.status === "conflict" && (
              <p role="status" className={styles.actionMessage}>
                Session state changed since last load. Refreshing...
              </p>
            )}
            {consistencyActionState.status === "network_uncertainty" && (
              <p role="alert" className={styles.actionMessage}>
                The check could not be confirmed. Refresh to see whether it completed before trying
                again.
              </p>
            )}
            {consistencyActionState.status === "not_found" && (
              <p role="alert" className={styles.actionMessage}>
                This demonstration session is no longer available.
              </p>
            )}
            <button
              type="button"
              className={styles.primaryAction}
              disabled={isConsistencyPending}
              onClick={onRunConsistencyCheck}
            >
              {isConsistencyPending ? "Running..." : "Run Consistency Check"}
            </button>
          </>
        ) : null}
      </div>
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
  const isClosePending = closeActionState.status === "pending";
  const isResolved = session.state === "resolved";

  return (
    <>
      <section
        aria-labelledby="session-identity-heading"
        className={styles.identityStrip}
      >
        <h2 id="session-identity-heading" className={styles.visuallyHidden}>
          Session
        </h2>
        <div className={styles.identityMain}>
          <div>
            <p className={styles.stripEyebrow}>Session Record</p>
            <p className={styles.stripId}>{shortId}</p>
          </div>
          <div className={styles.stripStateBlock}>
            <p className={styles.stripState}>{workflowLabel(session.state)}</p>
            <p className={styles.stripMode}>Synthetic only</p>
          </div>
        </div>
      </section>

      <SignalEventCard
        session={session}
        consistencyActionState={consistencyActionState}
        onRunConsistencyCheck={onRunConsistencyCheck}
      />

      {carePlan.status === "care_plan_available" && (
        <section aria-labelledby="careplan-heading" className={styles.contextSection}>
          <p className={styles.eyebrow}>Synthetic Context</p>
          <h2 id="careplan-heading" className={styles.sectionHeading}>
            Care Plan Reference
          </h2>
          <p className={styles.sourceLabel}>
            {carePlan.data.care_plan_excerpt.source_label}
          </p>
          <blockquote className={styles.contextQuote}>
            {carePlan.data.care_plan_excerpt.content}
          </blockquote>
          <div className={styles.tagRow}>
            <span className={styles.tag}>{carePlan.data.care_plan_excerpt.title}</span>
            <span className={styles.tag}>{carePlan.data.care_plan_excerpt.excerpt_id}</span>
            <span className={styles.tag}>{carePlan.data.care_plan_excerpt.version}</span>
          </div>
          <dl className={styles.fieldList}>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Relevant to</dt>
              <dd className={styles.fieldValue}>
                {carePlan.data.care_plan_excerpt.relevant_to}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Data mode</dt>
              <dd className={styles.fieldValue}>
                {dataModeLabel(carePlan.data.care_plan_excerpt.data_mode)}
              </dd>
            </div>
          </dl>
        </section>
      )}
      {carePlan.status === "care_plan_unavailable" &&
        CARE_PLAN_STATES.has(session.state) && (
          <section aria-labelledby="careplan-heading" className={styles.contextSection}>
            <p className={styles.eyebrow}>Synthetic Context</p>
            <h2 id="careplan-heading" className={styles.sectionHeading}>
              Care Plan Reference
            </h2>
            <p className={styles.unavailableMessage}>
              Care plan reference is temporarily unavailable.
            </p>
          </section>
        )}

      {session.state === "consistency_assessed" &&
        session.consistency_assessment !== null && (
          <div className={styles.observationWrap}>
            <ObservationForm
              apiBaseUrl={apiBaseUrl}
              sessionId={session.session_id}
              observationPrompt={session.consistency_assessment.observation_prompt}
              onSuccess={onObservationSuccess}
            />
          </div>
        )}

      {session.observation !== null && (
        <section aria-labelledby="observation-heading" className={styles.card}>
          <p className={styles.eyebrow}>Human Observation</p>
          <h2 id="observation-heading" className={styles.sectionHeading}>
            Caregiver Note
          </h2>
          <blockquote className={styles.observationText}>
            {session.observation.observation_text}
          </blockquote>
          <dl className={styles.fieldList}>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Attribution</dt>
              <dd className={styles.fieldValue}>Recorded by Caregiver</dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Data mode</dt>
              <dd className={styles.fieldValue}>
                {dataModeLabel(session.observation.data_mode)}
              </dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Recorded</dt>
              <dd className={styles.fieldValue}>
                <Timestamp iso={session.observation.recorded_at} />
              </dd>
            </div>
          </dl>
        </section>
      )}

      {session.state === "observation_recorded" && (
        <section
          aria-labelledby="close-session-action-heading"
          className={styles.card}
        >
          <p className={styles.eyebrow}>Review &amp; Close</p>
          <h2 id="close-session-action-heading" className={styles.sectionHeading}>
            Close Session Record
          </h2>
          {closeActionState.status === "conflict" && (
            <p role="status" className={styles.actionMessage}>
              Session state changed since last load. Refreshing...
            </p>
          )}
          {closeActionState.status === "network_uncertainty" && (
            <p role="alert" className={styles.actionMessage}>
              The action could not be confirmed. Refresh to check whether it completed before trying
              again.
            </p>
          )}
          {closeActionState.status === "not_found" && (
            <p role="alert" className={styles.actionMessage}>
              This demonstration session is no longer available.
            </p>
          )}
          <button
            type="button"
            className={styles.primaryAction}
            disabled={isClosePending}
            onClick={onCloseSession}
          >
            {isClosePending ? "Closing..." : "Close Session Record"}
          </button>
        </section>
      )}

      {summary.status === "summary_available" && (
        <section aria-labelledby="summary-heading" className={styles.contextSection}>
          <p className={styles.eyebrow}>Record Summary</p>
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
              <dd className={styles.fieldValue}>{summary.data.summary.record_note}</dd>
            </div>
            <div className={styles.fieldRow}>
              <dt className={styles.fieldLabel}>Data mode</dt>
              <dd className={styles.fieldValue}>
                {dataModeLabel(summary.data.summary.data_mode)}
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
          <section aria-labelledby="summary-heading" className={styles.contextSection}>
            <p className={styles.eyebrow}>Record Summary</p>
            <h2 id="summary-heading" className={styles.sectionHeading}>
              Session Summary
            </h2>
            <p className={styles.unavailableMessage}>
              Session summary is temporarily unavailable.
            </p>
          </section>
        )}

      <AuditHistorySection entries={session.audit_history} />

      {isResolved && (
        <nav aria-label="Continue" className={styles.continueRow}>
          <Link href="/routine" className={styles.continueLink}>
            Home
          </Link>
          <Link href="/routine/case-study" className={styles.continueLink}>
            Case Study
          </Link>
        </nav>
      )}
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
            Demonstration backend is not reachable. Check that the server is running.
          </p>
        )}
        {viewState.status === "session_not_found" && (
          <p className={styles.statusMessage}>
            This synthetic demonstration session is no longer available. The local server may have
            restarted.
          </p>
        )}
        {viewState.status === "malformed_response" && (
          <p className={styles.statusMessage}>
            The backend returned an unexpected response format.
          </p>
        )}
        {viewState.status === "configuration_error" && (
          <p className={styles.statusMessage}>
            Configuration error: NEXT_PUBLIC_API_BASE_URL is missing or invalid. Restart the frontend
            with a valid value to resolve this.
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
