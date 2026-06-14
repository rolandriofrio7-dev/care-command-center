import styles from "./page.module.css";
import HealthStatus from "../components/HealthStatus";

export default function HomePage() {
  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>Care Command Center</h1>
      <p className={styles.description}>
        This screen verifies the demonstration system connection. All data is
        synthetic and non-diagnostic.
      </p>
      <HealthStatus />
    </main>
  );
}
