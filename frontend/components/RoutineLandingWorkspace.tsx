"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createRoutineSession } from "../lib/routine-mutation-client";
import type { CreateSessionMutationResult } from "../lib/types/routine";
import { IOProductNav } from "./IOProductNav";
import styles from "./RoutineLandingWorkspace.module.css";

type LandingState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "backend_unavailable" }
  | { status: "configuration_error" }
  | { status: "malformed_response" }
  | { status: "unexpected_error" };

// Editorial design-philosophy blocks (Warm Precision direction).
const EDITORIAL_SECTIONS = [
  {
    index: "01 / PHILOSOPHY",
    heading: "Warm Precision",
    body: "Moving away from clinical sterility toward a sophisticated atmosphere that respects the gravity of caregiving.",
  },
  {
    index: "02 / ARCHITECTURE",
    heading: "Tonal Layering",
    body: "Hierarchy achieved through subtle depth and ambient shadows, supporting cognitive ease during information review.",
  },
];

// Truthful prototype-status rows. No live metrics.
const STATUS_ROWS = [
  { label: "Mode", value: "Synthetic only" },
  { label: "Storage", value: "In memory" },
];

// Immersive story narrative paragraphs.
const STORY_NARRATIVE = [
  "IO was born from the silent gaps in coordination. It is not a tool of surveillance, but a medium for shared awareness.",
  "Designed for the gravity of caregiving, it strips away clinical clutter to reveal the human rhythm underneath. IO is the clarity layer where fragmented information becomes shared context.",
];

// Truthful capability cards mapping to the real workflow.
const STORY_CAPABILITIES = [
  {
    heading: "Start Session",
    body: "Create a synthetic demonstration record and begin the review workflow.",
  },
  {
    heading: "Review Signal Context",
    body: "Inspect the simulated event and explicitly run the deterministic consistency check.",
  },
  {
    heading: "Record Human Observation",
    body: "Preserve caregiver-authored context in the caregiver's own words.",
  },
  {
    heading: "Review and Close",
    body: "Inspect provenance and audit history before explicitly closing the session record.",
  },
];

// Decorative white identity badge with a small red-glow node.
function HeroBadge() {
  return (
    <div className={styles.badge} aria-hidden="true">
      <span className={styles.badgeText}>IO</span>
      <span className={styles.badgeGlow} />
    </div>
  );
}

// Static, decorative coordination graphic. No live behavior, no animation.
function CoordinationGraphic() {
  return (
    <div className={styles.graphic} aria-hidden="true">
      <svg
        className={styles.graphicSvg}
        viewBox="0 0 360 264"
        preserveAspectRatio="xMidYMid meet"
        focusable="false"
      >
        <defs>
          <filter id="ioSignalGlow" x="-150%" y="-150%" width="400%" height="400%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Fine editorial lines and orbits */}
        <g fill="none" stroke="rgba(142, 142, 142, 0.32)" strokeWidth="1">
          <line x1="180" y1="118" x2="66" y2="56" />
          <line x1="180" y1="118" x2="300" y2="70" />
          <line x1="180" y1="118" x2="80" y2="190" />
          <line x1="180" y1="118" x2="294" y2="186" />
        </g>
        <g fill="none" stroke="rgba(142, 142, 142, 0.18)" strokeWidth="1">
          <circle cx="180" cy="118" r="70" />
          <circle cx="180" cy="118" r="108" />
        </g>

        {/* Small secondary nodes */}
        <g fill="#1b1c19">
          <circle cx="66" cy="56" r="3.5" />
          <circle cx="300" cy="70" r="3.5" />
          <circle cx="80" cy="190" r="3.5" />
          <circle cx="294" cy="186" r="3.5" />
        </g>

        {/* Central red-glow node */}
        <circle cx="180" cy="118" r="9" fill="#ff4d4d" filter="url(#ioSignalGlow)" />
        <circle cx="180" cy="118" r="3.4" fill="#ffffff" />

        {/* Small technical labels */}
        <g className={styles.graphicLabel} fill="#444748">
          <text x="44" y="46">NODE-01</text>
          <text x="282" y="60">NODE-02</text>
          <text x="60" y="208">NODE-03</text>
          <text x="272" y="204">NODE-04</text>
          <text x="196" y="110">SIG · 0.00</text>
        </g>

        {/* Bottom label */}
        <text
          className={styles.graphicCaption}
          x="180"
          y="250"
          textAnchor="middle"
          fill="#444748"
        >
          ORGANIZING SYSTEM SIGNALS
        </text>
      </svg>
    </div>
  );
}

export default function RoutineLandingWorkspace() {
  const router = useRouter();
  const [landingState, setLandingState] = useState<LandingState>({ status: "idle" });
  const isInFlight = useRef(false);
  const apiBaseUrl = process.env["NEXT_PUBLIC_API_BASE_URL"];

  const [isStoryOpen, setIsStoryOpen] = useState(false);
  const readMoreButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasStoryOpenRef = useRef(false);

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

  const openStory = useCallback(() => setIsStoryOpen(true), []);
  const closeStory = useCallback(() => setIsStoryOpen(false), []);

  // Scroll lock, focus entry, and Escape handling while the overlay is open.
  useEffect(() => {
    if (!isStoryOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsStoryOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isStoryOpen]);

  // Return focus to the read-more button after the overlay closes.
  useEffect(() => {
    if (wasStoryOpenRef.current && !isStoryOpen) {
      readMoreButtonRef.current?.focus();
    }
    wasStoryOpenRef.current = isStoryOpen;
  }, [isStoryOpen]);

  // The close button is the only interactive element, so keep Tab looping to it.
  const handleDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Tab") {
      event.preventDefault();
      closeButtonRef.current?.focus();
    }
  };

  const isPending = landingState.status === "pending";
  const isConfigError = landingState.status === "configuration_error";

  return (
    <div className={styles.workspace}>
      <header className={styles.topBar}>
        <span className={styles.topBarBrand}>
          <span className={styles.brandMark} aria-hidden="true" />
          <span className={styles.brandName}>IO</span>
        </span>
        <span className={styles.topBarMeta}>Synthetic Demonstration</span>
      </header>

      <section className={styles.hero}>
        <HeroBadge />
        <h2 className={styles.heroHeading}>Caregiver Clarity</h2>
        <p className={styles.heroDescription}>
          A working prototype for caregiver clarity and coordination.
        </p>
        <p className={styles.safetyNote}>
          Start a new synthetic routine signal documentation session. All data is
          demonstration-only.
        </p>
      </section>

      <div id="prototype-start" className={styles.actions}>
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

        <button
          type="button"
          ref={readMoreButtonRef}
          onClick={openStory}
          className={styles.readMore}
          aria-label="Read more about IO"
        >
          Read more &gt;
        </button>
      </div>

      <CoordinationGraphic />

      <section className={styles.editorial}>
        {EDITORIAL_SECTIONS.map((item) => (
          <article key={item.index} className={styles.editorialItem}>
            <span className={styles.editorialLine} aria-hidden="true" />
            <p className={styles.editorialIndex}>{item.index}</p>
            <h3 className={styles.editorialHeading}>{item.heading}</h3>
            <p className={styles.editorialBody}>{item.body}</p>
          </article>
        ))}
      </section>

      <section className={styles.status} aria-label="Prototype status">
        <h3 className={styles.statusHeading}>PROTOTYPE STATUS</h3>
        <dl className={styles.statusList}>
          {STATUS_ROWS.map((row) => (
            <div key={row.label} className={styles.statusRow}>
              <dt className={styles.statusLabel}>{row.label}</dt>
              <dd className={styles.statusValue}>{row.value}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.judgmentNote}>
          This synthetic demonstration supports review and does not replace caregiver or clinical
          judgment.
        </p>
      </section>

      {isStoryOpen && (
        <div
          className={styles.overlay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="io-story-title"
          onKeyDown={handleDialogKeyDown}
        >
          <header className={styles.storyTopBar}>
            <span className={styles.topBarBrand}>
              <span className={styles.storyCross} aria-hidden="true" />
              <span className={styles.brandName}>IO</span>
            </span>
            <button
              type="button"
              ref={closeButtonRef}
              onClick={closeStory}
              className={styles.closeButton}
              aria-label="Close IO story"
            >
              Close
            </button>
          </header>

          <div className={styles.overlayInner}>
            <p className={styles.storyLabel}>CAREGIVER CLARITY LAYER</p>
            <h2 id="io-story-title" className={styles.overlayTitle}>
              The Story of IO
            </h2>

            <section className={styles.narrative}>
              <h3 className={styles.narrativeHeading}>Precision in Presence</h3>
              {STORY_NARRATIVE.map((paragraph) => (
                <p key={paragraph.slice(0, 24)} className={styles.narrativeBody}>
                  {paragraph}
                </p>
              ))}
            </section>

            <div className={styles.capabilityGrid}>
              {STORY_CAPABILITIES.map((card) => (
                <article key={card.heading} className={styles.capabilityCard}>
                  <h3 className={styles.capabilityHeading}>{card.heading}</h3>
                  <p className={styles.capabilityBody}>{card.body}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      <IOProductNav active="home" />
    </div>
  );
}
