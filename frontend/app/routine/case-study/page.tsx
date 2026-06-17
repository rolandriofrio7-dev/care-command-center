import { IOProductNav } from "../../../components/IOProductNav";
import styles from "./page.module.css";

const ARCHITECTURE = [
  {
    name: "Next.js Interface",
    body: "React-based interface ensuring clear caregiver-facing presentation and accessible interaction.",
  },
  {
    name: "FastAPI Service",
    body: "Python service handling synthetic session state, validation, and explicit workflow transitions.",
  },
  {
    name: "Deterministic Rules",
    body: "The consistency check is a fixed, rule-based output — no model inference and no clinical interpretation.",
  },
  {
    name: "In-Memory Synthetic Repository",
    body: "Demonstration records held in memory only. No database, no persistence, no real patient data.",
  },
];

const BOUNDARIES = [
  {
    name: "Human Authority",
    body: "Every state-changing action requires explicit human activation.",
  },
  {
    name: "Synthetic Only",
    body: "The prototype uses demonstration-only records and makes no medical interpretation.",
  },
];

const VERIFICATION = [
  { name: "Backend tests", body: "Service behavior and workflow transitions covered by an automated Python suite." },
  { name: "Frontend unit/component tests", body: "Interface logic and rendering covered by an automated component suite." },
  { name: "Browser workflow tests", body: "The full caregiver workflow exercised end-to-end in a real browser against the real service." },
  { name: "Manual desktop and phone review", body: "Composition and accessibility reviewed by hand on desktop and a real phone." },
];

const PROVENANCE = [
  {
    actor: "Caregiver-authored",
    items: ["Observation text", "Explicit action", "Resolution decision"],
  },
  {
    actor: "System-authored",
    items: ["Synthetic event", "Deterministic consistency output", "Timestamps", "Audit transitions"],
  },
];

const LIMITATIONS = [
  "In-memory state",
  "Restart clears sessions",
  "No real patient data",
  "No clinical validation",
  "No multi-user system",
  "No production deployment",
  "No external hardware",
];

export default function CaseStudyPage() {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <header className={styles.hero}>
          <p className={styles.heroLabel}>EVIDENCE &amp; ETHICS</p>
          <h1 className={styles.heroHeading}>Technical and Human Truth</h1>
          <p className={styles.heroBody}>
            A transparent view of the working architecture, safety boundaries, verification, and
            provenance behind the IO caregiver coordination prototype.
          </p>
        </header>

        <section className={styles.section} aria-labelledby="cs-architecture">
          <p className={styles.sectionLabel}>01 / Architecture</p>
          <h2 id="cs-architecture" className={styles.sectionHeading}>
            Working Architecture
          </h2>
          <div className={styles.cardGrid}>
            {ARCHITECTURE.map((item) => (
              <article key={item.name} className={styles.card}>
                <h3 className={styles.cardHeading}>{item.name}</h3>
                <p className={styles.cardBody}>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="cs-boundaries">
          <p className={styles.sectionLabel}>02 / Safety &amp; Boundaries</p>
          <h2 id="cs-boundaries" className={styles.sectionHeading}>
            Safety and Boundaries
          </h2>
          <div className={styles.cardGrid}>
            {BOUNDARIES.map((item) => (
              <article key={item.name} className={styles.boundaryCard}>
                <h3 className={styles.cardHeading}>{item.name}</h3>
                <p className={styles.cardBody}>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="cs-verification">
          <p className={styles.sectionLabel}>03 / Verification</p>
          <h2 id="cs-verification" className={styles.sectionHeading}>
            How It Is Verified
          </h2>
          <ul className={styles.verificationList}>
            {VERIFICATION.map((item) => (
              <li key={item.name} className={styles.verificationItem}>
                <span className={styles.verificationName}>{item.name}</span>
                <span className={styles.verificationBody}>{item.body}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="cs-provenance">
          <p className={styles.sectionLabel}>04 / Provenance</p>
          <h2 id="cs-provenance" className={styles.sectionHeading}>
            Data Attribution
          </h2>
          <div className={styles.cardGrid}>
            {PROVENANCE.map((group) => (
              <article key={group.actor} className={styles.card}>
                <h3 className={styles.cardHeading}>{group.actor}</h3>
                <ul className={styles.provenanceList}>
                  {group.items.map((item) => (
                    <li key={item} className={styles.provenanceItem}>
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="cs-limitations">
          <p className={styles.sectionLabel}>05 / Limitations</p>
          <h2 id="cs-limitations" className={styles.sectionHeading}>
            Current Limitations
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

      <IOProductNav active="case-study" />
    </div>
  );
}
