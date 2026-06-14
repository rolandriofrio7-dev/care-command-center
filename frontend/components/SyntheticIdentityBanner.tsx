import styles from "./SyntheticIdentityBanner.module.css";

export default function SyntheticIdentityBanner() {
  return (
    <header role="banner" aria-label="Synthetic data notice">
      <div className={styles.banner}>
        <p className={styles.text}>
          SYNTHETIC DEMONSTRATION DATA ONLY — NOT REAL PATIENT DATA.
        </p>
      </div>
    </header>
  );
}
