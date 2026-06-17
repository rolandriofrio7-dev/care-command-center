import { IOProductNav } from "../../../components/IOProductNav";
import styles from "./page.module.css";

const NARRATIVE = [
  "IO was born from the silent gaps in coordination. It is not a tool of surveillance, but a medium for shared awareness.",
  "Designed for the gravity of caregiving, it strips away clinical clutter to reveal the human rhythm underneath. IO is the clarity layer where fragmented information becomes shared context.",
];

const CAPABILITIES = [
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

const LIMITATIONS = [
  "Synthetic data only",
  "No diagnosis",
  "No automatic clinical action",
  "No persistent storage",
  "No production deployment claim",
];

export default function StoryPage() {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <span className={styles.cross} aria-hidden="true" />
        <h1 className={styles.title}>The Story of IO</h1>
        <p className={styles.label}>CAREGIVER CLARITY LAYER</p>

        <section className={styles.narrative} aria-labelledby="story-narrative-heading">
          <h2 id="story-narrative-heading" className={styles.narrativeHeading}>
            Precision in Presence
          </h2>
          {NARRATIVE.map((paragraph) => (
            <p key={paragraph.slice(0, 24)} className={styles.narrativeBody}>
              {paragraph}
            </p>
          ))}
        </section>

        <section className={styles.block} aria-labelledby="story-capabilities-heading">
          <h2 id="story-capabilities-heading" className={styles.blockHeading}>
            Prototype Capabilities
          </h2>
          <div className={styles.capabilityGrid}>
            {CAPABILITIES.map((card) => (
              <article key={card.heading} className={styles.capabilityCard}>
                <h3 className={styles.capabilityHeading}>{card.heading}</h3>
                <p className={styles.capabilityBody}>{card.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.block} aria-labelledby="story-limitations-heading">
          <h2 id="story-limitations-heading" className={styles.blockHeading}>
            Explicit Limitations
          </h2>
          <ul className={styles.limitationList}>
            {LIMITATIONS.map((item) => (
              <li key={item} className={styles.limitationItem}>
                {item}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <IOProductNav active="story" />
    </div>
  );
}
