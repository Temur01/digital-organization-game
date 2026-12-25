import { useEffect, useState, type CSSProperties } from 'react';
import { MEASURES_TO_PICK, scoreCase, SCORING, type CaseState } from '../../cases/engine';
import type { CaseDef } from '../../cases/types';
import { cases as t } from '../../content/uz/cases';
import { starsFor } from '../../progress/activities';
import { celebrate } from '../../ui/anim';
import { Button } from '../../ui/Button';
import { Stars } from '../../ui/Stars';
import styles from '../cases.module.css';
import { ChainAxis } from './ChainAxis';

const MAX = { evidence: SCORING.evidence, chain: SCORING.chain[0], root: SCORING.root, measures: SCORING.measure * MEASURES_TO_PICK };

interface Props {
  def: CaseDef;
  state: CaseState;
  onRestart(): void;
  onLeave(): void;
}

export function Debrief({ def, state, onRestart, onLeave }: Props) {
  const score = scoreCase(def, state);
  const stars = starsFor(score.total, 100);
  const [tried, setTried] = useState<string | null>(state.measures[0] ?? null);
  const measure = def.measures.find((m) => m.id === tried);
  const cut = def.steps.findIndex((s) => s.id === measure?.breaks);

  useEffect(() => {
    if (stars === 3) celebrate('small');
  }, [stars]);

  return (
    <section>
      <div className={styles.result}>
        <div>
          <h2 tabIndex={-1} data-stage-heading className={styles.question}>
            {t.debrief.title}
          </h2>
          <p className={styles.score}>{t.debrief.score(score.total)}</p>
          <Stars value={stars} size="lg" pop />
        </div>
        <dl className={styles.breakdown} aria-label={t.debrief.breakdown}>
          {(Object.keys(MAX) as (keyof typeof MAX)[]).map((part) => (
            <div key={part} style={{ '--fill': `${(score[part] / MAX[part]) * 100}%` } as CSSProperties}>
              <dt>{t.debrief.parts[part]}</dt>
              <dd>
                {score[part]} / {MAX[part]}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <h2 className={styles.question}>{t.debrief.whatIf}</h2>
      <p className={styles.help}>{t.debrief.whatIfHelp}</p>
      <ChainAxis def={def} state={state} breaks={measure?.breaks} full />
      <div className={styles.whatIf}>
        <ul className={styles.tries}>
          {def.measures.map((m) => (
            <li key={m.id}>
              <button type="button" aria-pressed={tried === m.id} onClick={() => setTried(m.id)}>
                <span>{m.text}</span>
                <small>
                  <span data-best={m.best || undefined}>{m.best ? t.debrief.best : t.debrief.weak}</span>
                  {state.measures.includes(m.id) && <span>{t.debrief.picked}</span>}
                </small>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.outcome} role="status">
          {measure && (
            <>
              <p className={styles.outcomeLead}>{cut >= 0 ? t.debrief.cutAt(cut + 1, def.steps[cut]!.short) : t.debrief.noCut}</p>
              <p>{measure.why}</p>
            </>
          )}
        </div>
        <div className={styles.story}>
          <h3>{t.debrief.story}</h3>
          <p>{def.debrief.story}</p>
        </div>
      </div>

      <div className={styles.habit}>
        <h3>{t.debrief.habit}</h3>
        <p>{def.debrief.habit}</p>
      </div>
      <div className={styles.stageFoot}>
        <Button variant="secondary" onClick={onRestart}>
          {t.debrief.again}
        </Button>
        <Button onClick={onLeave}>{t.debrief.toList}</Button>
      </div>
    </section>
  );
}
