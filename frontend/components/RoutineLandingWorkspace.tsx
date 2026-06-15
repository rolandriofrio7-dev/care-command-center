"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createRoutineSession } from "../lib/routine-mutation-client";
import type { CreateSessionMutationResult } from "../lib/types/routine";
import styles from "./RoutineLandingWorkspace.module.css";

type LandingState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "backend_unavailable" }
  | { status: "configuration_error" }
  | { status: "malformed_response" }
  | { status: "unexpected_error" };

export default function RoutineLandingWorkspace() {
  const router = useRouter();
  const [landingState, setLandingState] = useState<LandingState>({ status: "idle" });
  const isInFlight = useRef(false);
  const apiBaseUrl = process.env["NEXT_PUBLIC_API_BASE_URL"];

  const handleStart = async () => {
    if (isInFlight.current) return;
    isInFlight.current = true;
    setLandingState({ status: "pending" });

    const result: CreateSessionMutationResult = await createRoutineSession(apiBaseUrl);

    if (result.status === "created") {
      router.push(`/routine/${result.session.session_id}`);
      return;
    }

    isInFlight.current = false;

    if (result.status === "configuration_error") {
      setLandingState({ status: "configuration_error" });
      return;
    }
    if (result.status === "malformed_response") {
      setLandingState({ status: "malformed_response" });
      return;
    }
    if (result.status === "backend_unavailable") {
      setLandingState({ status: "backend_unavailable" });
      return;
    }
    setLandingState({ status: "unexpected_error" });
  };

  const isPending = landingState.status === "pending";
  const isConfigError = landingState.status === "configuration_error";

  return (
    <div className={styles.workspace}>
      <p className={styles.description}>
        Start a new synthetic routine signal documentation session. All data is demonstration-only.
      </p>

      {landingState.status === "backend_unavailable" && (
        <p role="alert" className={styles.errorMessage}>
          The demonstration system is not reachable. Check that the backend server is running, then
          try again.
        </p>
      )}
      {landingState.status === "configuration_error" && (
        <p role="alert" className={styles.errorMessage}>
          Configuration error: NEXT_PUBLIC_API_BASE_URL is missing or invalid. Restart the frontend
          with a valid value.
        </p>
      )}
      {landingState.status === "malformed_response" && (
        <p role="alert" className={styles.errorMessage}>
          The server returned an unexpected response. The backend may be starting up. Try again in a
          moment.
        </p>
      )}
      {landingState.status === "unexpected_error" && (
        <p role="alert" className={styles.errorMessage}>
          An unexpected error occurred. Please try again.
        </p>
      )}

      <button
        type="button"
        onClick={handleStart}
        disabled={isPending || isConfigError}
        className={styles.startButton}
      >
        {isPending ? "Starting..." : "Start New Session"}
      </button>
    </div>
  );
}
