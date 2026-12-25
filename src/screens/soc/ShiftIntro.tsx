import { useState } from 'react';
import { useGameStore } from '../../app/store';
import { SHIFTS } from '../../content/soc';
import { soc as t } from '../../content/uz/soc';
import { training } from '../../content/uz/training';
import { SHIFT_IDS, type ShiftId, type SocState } from '../../soc/types';
import { Button } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { TrainingPage } from '../../ui/ops/TrainingPage';
import { Stars } from '../../ui/Stars';
import styles from '../soc.module.css';

interface Props {
  run: SocState | null;
  onStart(id: ShiftId): void;
  onResume(): void;
}

export function ShiftIntro({ run, onStart, onResume }: Props) {
  const bests = useGameStore((s) => s.progress.activities);
  const [replacing, setReplacing] = useState<ShiftId | null>(null);
  const choose = (id: ShiftId) => (run ? setReplacing(id) : onStart(id));

  return (
    <TrainingPage title={t.title} lead={t.lead}>
      {run && (
        <section className={styles.resume}>
          <div>
            <h2>{t.resumeTitle(t.shifts[run.shift].name)}</h2>
            <p>{t.resumeText(Object.keys(run.calls).length, SHIFTS[run.shift].alerts.length)}</p>
          </div>
          <Button onClick={onResume}>{t.resume}</Button>
        </section>
      )}
      <div className={styles.intro}>
        <section aria-labelledby="soc-shifts">
          <h2 id="soc-shifts">{t.shiftsTitle}</h2>
          <ul className={styles.shifts}>
            {SHIFT_IDS.map((id) => {
              const best = bests?.[`soc:${id}`];
              const info = t.shifts[id];
              return (
                <li key={id}>
                  <div className={styles.shiftText}>
                    <h3>{info.name}</h3>
                    <p>{info.text}</p>
                    <p className={styles.shiftFacts}>
                      <strong>{info.level}</strong> {t.shiftFacts(SHIFTS[id].alerts.length, SHIFTS[id].budget)}
                    </p>
                  </div>
                  <div className={styles.shiftBest}>
                    {best ? (
                      <>
                        <Stars value={best.stars} size="sm" />
                        <span>{training.best(best.score, best.maxScore)}</span>
                      </>
                    ) : (
                      <span>{training.notPlayed}</span>
                    )}
                  </div>
                  <Button variant="secondary" aria-label={t.startLabel(info.name)} onClick={() => choose(id)}>
                    {t.start}
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
        <section className={styles.rules} aria-labelledby="soc-rules">
          <h2 id="soc-rules">{t.rulesTitle}</h2>
          <ol>
            {t.rules.map((r) => (
              <li key={r.title}>
                <strong>{r.title}</strong>
                <span>{r.text}</span>
              </li>
            ))}
          </ol>
          <p>{t.noRush}</p>
        </section>
      </div>
      {replacing && (
        <ConfirmDialog
          title={t.replaceTitle}
          text={t.replaceText}
          confirmLabel={t.replaceConfirm}
          onCancel={() => setReplacing(null)}
          onConfirm={() => onStart(replacing)}
        />
      )}
    </TrainingPage>
  );
}
