import RoutineLandingWorkspace from "../../components/RoutineLandingWorkspace";
import styles from "./page.module.css";

export default function RoutineLandingPage() {
  return (
    <main className={styles.main}>
      {/* Accessible page heading retained for assistive technology and the existing
          test contract; visually hidden so the Stitch landing reads as one experience. */}
      <h1 className={styles.visuallyHidden}>New Demonstration Session</h1>
      <RoutineLandingWorkspace />
    </main>
  );
}
