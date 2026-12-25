import { GRADE_LABELS, soc as t } from '../../content/uz/soc';
import type { Call, SocAlert } from '../../soc/types';
import styles from '../soc.module.css';

/** Qarordan keyingi izoh: ish stolida ham, hisobotda ham bir xil */
export function Explanation({ alert, call, opened }: { alert: SocAlert; call: Call; opened: string[] }) {
  const chosen = alert.responses.find((r) => r.id === call.responseId);
  const best = alert.responses.find((r) => r.grade === 'best');
  return (
    <div className={styles.explain}>
      {chosen && (
        <section>
          <h3>{t.yourResponse}</h3>
          <p>
            <strong>{chosen.text}</strong>
            {alert.truth === 'threat' && <span className={styles.gradeNote}> ({GRADE_LABELS[chosen.grade]})</span>}
          </p>
          <p>{chosen.why}</p>
        </section>
      )}
      {best && best !== chosen && (
        <section>
          <h3>{t.bestResponse}</h3>
          <p>
            <strong>{best.text}</strong>
          </p>
          <p>{best.why}</p>
        </section>
      )}
      <section>
        <h3>{t.whyTitle}</h3>
        <p>{alert.why}</p>
        {call.verdict === 'harmless' && alert.ifMissed && (
          <p>
            <strong>{t.ifMissed}:</strong> {alert.ifMissed}
          </p>
        )}
      </section>
      <section>
        <h3>{t.keyEvidence}</h3>
        <ul>
          {alert.evidence
            .filter((e) => e.finding)
            .map((e) => (
              <li key={e.id}>
                <strong>{e.label}</strong>
                {!opened.includes(e.id) && <span className={styles.gradeNote}> ({t.notOpened})</span>}
                <br />
                {e.finding}
              </li>
            ))}
        </ul>
      </section>
      <section className={styles.habit}>
        <h3>{t.habit}</h3>
        <p>{alert.habit}</p>
      </section>
    </div>
  );
}
