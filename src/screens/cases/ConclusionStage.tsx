import { CircleAlert, CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { answerRoot, MEASURES_TO_PICK, toggleMeasure } from '../../cases/engine';
import { cases as t } from '../../content/uz/cases';
import { playGameAudio } from '../../game/audio/audioEvents';
import { Button } from '../../ui/Button';
import styles from '../cases.module.css';
import type { StageProps } from './CasePlay';
import { Reference } from './Reference';

export function ConclusionStage({ def, state, onChange, onClose }: StageProps & { onClose(): void }) {
  const [root, setRoot] = useState<string | null>(null);
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  const reference = <Reference def={def} marked={state.marked} selected={evidenceId} onSelect={setEvidenceId} />;

  if (state.phase === 'root') {
    return (
      <section className={[styles.split, styles.splitChain, styles.conclusion].join(' ')}>
        <div className={styles.sequence}>
          <h2 id="case-root" tabIndex={-1} data-stage-heading className={styles.question}>
            {def.rootQuestion}
          </h2>
          <div role="radiogroup" aria-labelledby="case-root" className={styles.options}>
            {def.roots.map((r) => (
              <label key={r.id} className={styles.option}>
                <input type="radio" name="case-root" checked={root === r.id} onChange={() => setRoot(r.id)} />
                <span>{r.text}</span>
              </label>
            ))}
          </div>
          <div className={styles.stageFoot}>
            <Button
              disabled={!root}
              onClick={() => {
                playGameAudio({ type: 'quizAnswer', correct: !!def.roots.find((r) => r.id === root)?.correct });
                onChange(answerRoot(def, state, root!));
              }}
            >
              {t.root.submit}
            </Button>
          </div>
        </div>
        {reference}
      </section>
    );
  }

  const chosen = def.roots.find((r) => r.id === state.rootId)!;
  const correct = def.roots.find((r) => r.correct)!;
  const full = state.measures.length === MEASURES_TO_PICK;
  return (
    <section className={[styles.split, styles.splitChain, styles.conclusion].join(' ')}>
      <div className={styles.sequence}>
        <div className={styles.verdict} data-verdict={chosen.correct ? 'hit' : 'miss'} tabIndex={-1} data-stage-heading>
          {chosen.correct ? <CircleCheck aria-hidden="true" /> : <CircleAlert aria-hidden="true" />}
          <div>
            <p>
              <strong>{chosen.correct ? t.measures.right : t.measures.wrong}.</strong> {chosen.why}
            </p>
            {!chosen.correct && (
              <p>
                <strong>{correct.text}.</strong> {correct.why}
              </p>
            )}
          </div>
        </div>
        <h2 id="case-measures" className={styles.question}>
          {t.measures.title}
        </h2>
        <p className={styles.help}>{t.measures.help}</p>
        <div role="group" aria-labelledby="case-measures" className={styles.options}>
          {def.measures.map((m) => {
            const checked = state.measures.includes(m.id);
            return (
              <label key={m.id} className={styles.option}>
                <input type="checkbox" checked={checked} disabled={full && !checked} onChange={() => onChange(toggleMeasure(state, m.id))} />
                <span>{m.text}</span>
              </label>
            );
          })}
        </div>
        <div className={styles.stageFoot}>
          <p role="status">{t.measures.count(state.measures.length)}</p>
          <Button disabled={!full} onClick={onClose}>
            {t.measures.submit}
          </Button>
        </div>
      </div>
      {reference}
    </section>
  );
}
