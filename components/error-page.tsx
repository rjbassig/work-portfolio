import Link from "next/link";
import { Saturn } from "./saturn";
import styles from "./error-page.module.css";

type ErrorPageProps = {
  code: string;
  tip: string;
};

export function ErrorPage({ code, tip }: ErrorPageProps) {
  return (
    <section className={styles.page} aria-labelledby="error-code">
      <div className={styles.stars} aria-hidden="true" />
      <div className={styles.composition}>
        <div className={styles.saturn}>
          <Saturn interactive />
        </div>
        <p className={styles.instruction}>DRAG TO EXPLORE</p>
        <h1 id="error-code" className={styles.code}>{code}</h1>
        <p className={styles.tip}>Tip: {tip}</p>
        <Link className={styles.return} href="/" aria-label="Return to the portfolio homepage">
          <span aria-hidden="true">←</span> Return
        </Link>
      </div>
    </section>
  );
}
