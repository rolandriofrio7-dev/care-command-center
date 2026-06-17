import RoutineSessionWorkspace from "../../../components/RoutineSessionWorkspace";
import { IOSessionAppBar } from "../../../components/IOProductNav";
import styles from "./page.module.css";

export default async function RoutineSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  return (
    <main className={styles.main}>
      {/* Accessible page heading retained for assistive technology and the existing
          test contract; visually hidden so the Stitch composition reads as one experience. */}
      <h1 className={styles.visuallyHidden}>Session Review</h1>

      <IOSessionAppBar />

      <p className={styles.safetyLine}>
        This synthetic demonstration supports review and does not replace caregiver or clinical
        judgment.
      </p>

      <RoutineSessionWorkspace sessionId={sessionId} />
    </main>
  );
}
