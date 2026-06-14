import RoutineSessionWorkspace from "../../../components/RoutineSessionWorkspace";
import styles from "./page.module.css";

export default async function RoutineSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>Session Review</h1>
      <p className={styles.safetyLine}>
        This synthetic demonstration supports review and does not replace caregiver or clinical judgment.
      </p>
      <RoutineSessionWorkspace sessionId={sessionId} />
    </main>
  );
}
