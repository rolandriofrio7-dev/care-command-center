import RoutineLandingWorkspace from "../../components/RoutineLandingWorkspace";
import styles from "./page.module.css";

export default function RoutineLandingPage() {
  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>New Demonstration Session</h1>
      <p className={styles.safetyLine}>
        This synthetic demonstration supports review and does not replace caregiver or clinical
        judgment.
      </p>
      <RoutineLandingWorkspace />
    </main>
  );
}
