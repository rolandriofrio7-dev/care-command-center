"use client";

import { useState, useEffect, useCallback } from "react";
import type { HealthViewState } from "../lib/types/health";
import { fetchHealth } from "../lib/health-client";
import styles from "./HealthStatus.module.css";

const RECOVERABLE_STATES = new Set(["backend_unavailable", "malformed_response"]);

function StatusMessage({ state }: { state: HealthViewState }) {
  if (state.status === "loading") {
    return <p className={styles.statusLine}>Connecting to demonstration system…</p>;
  }

  if (state.status === "connected") {
    return (
      <>
        <p className={styles.statusLine}>Demonstration system connected.</p>
        <ul className={styles.fieldList}>
          <li className={styles.fieldItem}>
            <span className={styles.fieldKey}>implemented_phase</span>
            <span className={styles.fieldValue}>{state.data.implemented_phase}</span>
          </li>
          <li className={styles.fieldItem}>
            <span className={styles.fieldKey}>data_mode</span>
            <span className={styles.fieldValue}>{state.data.data_mode}</span>
          </li>
          <li className={styles.fieldItem}>
            <span className={styles.fieldKey}>system</span>
            <span className={styles.fieldValue}>{state.data.system}</span>
          </li>
          <li className={styles.fieldItem}>
            <span className={styles.fieldKey}>diagnostic</span>
            <span className={styles.fieldValue}>{String(state.data.diagnostic)}</span>
          </li>
          <li className={styles.fieldItem}>
            <span className={styles.fieldKey}>ai_required</span>
            <span className={styles.fieldValue}>{String(state.data.ai_required)}</span>
          </li>
        </ul>
      </>
    );
  }

  if (state.status === "backend_unavailable") {
    return (
      <p className={styles.statusLine}>
        Demonstration backend is not reachable. Check that the server is running.
      </p>
    );
  }

  if (state.status === "malformed_response") {
    return (
      <p className={styles.statusLine}>
        The backend returned an unexpected response format.
      </p>
    );
  }

  return (
    <p className={styles.statusLine}>
      Configuration error: NEXT_PUBLIC_API_BASE_URL is missing or invalid. Restart
      the frontend with a valid value to resolve this.
    </p>
  );
}

export default function HealthStatus() {
  const [viewState, setViewState] = useState<HealthViewState>({ status: "loading" });

  const apiBaseUrl = process.env["NEXT_PUBLIC_API_BASE_URL"];

  useEffect(() => {
    void fetchHealth(apiBaseUrl).then(setViewState);
  }, [apiBaseUrl]);

  const handleRetry = useCallback(() => {
    setViewState({ status: "loading" });
    void fetchHealth(apiBaseUrl).then(setViewState);
  }, [apiBaseUrl]);

  const isRecoverable = RECOVERABLE_STATES.has(viewState.status);

  return (
    <section aria-label="System connection status" className={styles.container}>
      <p className={styles.label} aria-hidden="true">
        System Status
      </p>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <StatusMessage state={viewState} />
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
    </section>
  );
}
