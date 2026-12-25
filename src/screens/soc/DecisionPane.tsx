import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { forwardRef, useState } from 'react';
import { soc as t } from '../../content/uz/soc';
import { outcomeOf, toneOf } from '../../soc/engine';
import type { Call, SocAlert, Verdict } from '../../soc/types';
import { Button } from '../../ui/Button';
import styles from '../soc.module.css';
import { TONE_ICON } from './tone';
import { Explanation } from './Explanation';

const VERDICTS: Verdict[] = ['harmless', 'threat'];

interface Props {
  alert: SocAlert;
  call: Call | undefined;
  opened: string[];
  onConfirm(call: Call): void;
  onNext: (() => void) | null;
  onHandOver(): void;
}

export const DecisionPane = forwardRef<HTMLHeadingElement, Props>(function DecisionPane({ alert, call, opened, onConfirm, onNext, onHandOver }, ref) {
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [responseId, setResponseId] = useState<string | null>(null);

  if (call) {
    const outcome = outcomeOf(alert, call, opened);
    const tone = toneOf(outcome);
    const Icon = TONE_ICON[tone];
    return (
      <section className={[styles.pane, styles.decision].join(' ')} aria-labelledby="soc-decision">
        <div className={[styles.result, styles[`result_${tone}`]].join(' ')}>
          <Icon size="1.75rem" aria-hidden="true" />
          <div>
            <h2 id="soc-decision" ref={ref} tabIndex={-1}>
              {t.resultHead(outcome)}
            </h2>
            <p>
              <strong>{t.points(outcome.points.total)}</strong>
              {outcome.defenseLoss > 0 && <span>{t.meterDefense(outcome.defenseLoss)}</span>}
              {outcome.trustLoss > 0 && <span>{t.meterTrust(outcome.trustLoss)}</span>}
            </p>
          </div>
        </div>
        <div className={styles.scroll} tabIndex={0} role="region" aria-label={t.explanation}>
          <Explanation alert={alert} call={call} opened={opened} />
        </div>
        <div className={styles.commit}>{onNext ? <Button onClick={onNext}>{t.next}</Button> : <Button onClick={onHandOver}>{t.handOver}</Button>}</div>
      </section>
    );
  }

  const ready = verdict === 'harmless' || (verdict === 'threat' && responseId !== null);
  const status = !verdict ? t.needVerdict : !ready ? t.needResponse : opened.length === 0 ? t.noEvidenceWarning : '';

  return (
    <section className={[styles.pane, styles.decision].join(' ')} aria-labelledby="soc-decision">
      <div className={styles.paneHead}>
        <h2 id="soc-decision" ref={ref} tabIndex={-1}>
          {t.decisionTitle}
        </h2>
      </div>
      <div className={styles.scroll}>
        <fieldset className={styles.verdicts}>
          <legend>{t.verdictQuestion}</legend>
          {VERDICTS.map((v) => {
            const Icon = v === 'harmless' ? ShieldCheck : ShieldAlert;
            return (
              <label key={v}>
                <input type="radio" name="soc-verdict" checked={verdict === v} onChange={() => setVerdict(v)} />
                <Icon size="1.4rem" aria-hidden="true" />
                <span>
                  <strong>{t.verdicts[v]}</strong> <small>{t.verdictHints[v]}</small>
                </span>
              </label>
            );
          })}
        </fieldset>
        {verdict === 'threat' && (
          <fieldset className={styles.responses}>
            <legend>{t.responseQuestion}</legend>
            {alert.responses.map((r) => (
              <label key={r.id}>
                <input type="radio" name="soc-response" checked={responseId === r.id} onChange={() => setResponseId(r.id)} />
                <span>{r.text}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
      <div className={styles.commit}>
        <p id="soc-status" role="status">
          {status}
        </p>
        <Button
          disabled={!ready}
          aria-describedby="soc-status"
          onClick={() => verdict && onConfirm({ verdict, responseId: verdict === 'threat' ? responseId : null })}
        >
          {t.confirm}
        </Button>
      </div>
    </section>
  );
});
