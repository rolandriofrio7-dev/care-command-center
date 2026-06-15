"use client";

import { useState, useRef, useId } from "react";
import { recordRoutineObservation } from "../lib/routine-mutation-client";
import styles from "./ObservationForm.module.css";

const MAX_LENGTH = 1000;

type FormState =
  | { tag: "idle" }
  | { tag: "pending" }
  | { tag: "client_error"; message: string }
  | { tag: "server_error"; message: string }
  | { tag: "conflict" }
  | { tag: "network_uncertainty" }
  | { tag: "not_found" };

interface ObservationFormProps {
  apiBaseUrl: string | undefined;
  sessionId: string;
  observationPrompt: string;
  onSuccess: () => Promise<void>;
}

export default function ObservationForm({
  apiBaseUrl,
  sessionId,
  observationPrompt,
  onSuccess,
}: ObservationFormProps) {
  const [text, setText] = useState("");
  const [formState, setFormState] = useState<FormState>({ tag: "idle" });
  const isInFlight = useRef(false);
  const textareaId = useId();
  const helperId = useId();
  const errorId = useId();
  const countId = useId();

  const hasError =
    formState.tag === "client_error" || formState.tag === "server_error";
  const errorMessage =
    formState.tag === "client_error" || formState.tag === "server_error"
      ? formState.message
      : null;

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    if (hasError) {
      setFormState({ tag: "idle" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (text.length === 0) {
      setFormState({ tag: "client_error", message: "Observation text is required." });
      return;
    }
    if (text.trim().length === 0) {
      setFormState({
        tag: "client_error",
        message: "Observation text must not be empty or whitespace only.",
      });
      return;
    }
    if (text.trim().length > MAX_LENGTH) {
      setFormState({
        tag: "client_error",
        message: "Observation text must not exceed 1000 characters after trimming.",
      });
      return;
    }

    if (isInFlight.current) return;
    isInFlight.current = true;
    setFormState({ tag: "pending" });

    const result = await recordRoutineObservation(apiBaseUrl, sessionId, text.trim());

    if (result.status === "created") {
      await onSuccess();
      return;
    }

    isInFlight.current = false;

    if (result.status === "conflict") {
      setFormState({ tag: "conflict" });
      void onSuccess();
      return;
    }

    if (result.status === "validation_error") {
      setFormState({ tag: "server_error", message: result.message });
      return;
    }

    if (result.status === "backend_unavailable") {
      setFormState({ tag: "network_uncertainty" });
      return;
    }

    if (result.status === "session_not_found") {
      setFormState({ tag: "not_found" });
      return;
    }

    setFormState({
      tag: "server_error",
      message: "An unexpected error occurred. Please try again.",
    });
  };

  const isPending = formState.tag === "pending";
  const ariaDescribedBy = [helperId, countId, hasError ? errorId : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <section aria-labelledby="observation-form-heading" className={styles.section}>
      <h2 id="observation-form-heading" className={styles.heading}>
        Record Caregiver Observation
      </h2>

      <form onSubmit={handleSubmit} noValidate>
        {formState.tag === "conflict" && (
          <p role="status" className={styles.statusMessage}>
            The session state has changed since this page loaded. The display will refresh.
          </p>
        )}
        {formState.tag === "network_uncertainty" && (
          <p role="alert" className={styles.statusMessage}>
            The observation could not be confirmed as saved. Refresh the page to check whether it
            was recorded before trying again.
          </p>
        )}
        {formState.tag === "not_found" && (
          <p role="alert" className={styles.statusMessage}>
            This demonstration session is no longer available.
          </p>
        )}
        {hasError && (
          <p id={errorId} role="alert" className={styles.errorMessage}>
            {errorMessage}
          </p>
        )}

        <div className={styles.formGroup}>
          <label htmlFor={textareaId} className={styles.label}>
            Caregiver Observation
          </label>
          <p id={helperId} className={styles.helperText}>
            {observationPrompt}
          </p>
          <textarea
            id={textareaId}
            value={text}
            onChange={handleTextChange}
            className={styles.textarea}
            aria-describedby={ariaDescribedBy}
            aria-invalid={hasError ? "true" : undefined}
            disabled={isPending}
          />
          <p id={countId} className={styles.charCount} aria-live="off">
            {text.length} / {MAX_LENGTH} characters
          </p>
        </div>

        <button type="submit" disabled={isPending} className={styles.submitButton}>
          {isPending ? "Saving..." : "Record Observation"}
        </button>
      </form>
    </section>
  );
}
