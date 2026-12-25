import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../app/store';
import type { CaseSessions } from '../../cases/session';
import type { CaseId } from '../../cases/types';
import { CASES } from '../../content/cases';
import { cases as t } from '../../content/uz/cases';
import { FIELD_LABELS } from '../../content/uz/training';
import { activityKey } from '../../progress/activities';
import { Button } from '../../ui/Button';
import { Stars } from '../../ui/Stars';
import styles from '../cases.module.css';

interface Props {
  running: CaseSessions['cases'];
  onOpen(id: CaseId, fresh: boolean): void;
}

export function CaseList({ running, onOpen }: Props) {
  const bests = useGameStore((s) => s.progress.activities);
  const [open, setOpen] = useState<CaseId | null>(
    () => CASES.find((c) => running[c.id])?.id ?? CASES.find((c) => !bests?.[activityKey('case', c.id)])?.id ?? null,
  );

  return (
    <ul className={styles.caseList} aria-label={t.list.label}>
      {CASES.map((def) => {
        const best = bests?.[activityKey('case', def.id)];
        const expanded = open === def.id;
        const panel = `case-${def.id}`;
        return (
          <li key={def.id} className={styles.caseItem} data-open={expanded || undefined}>
            <h2 className={styles.caseHeading}>
              <button type="button" className={styles.caseRow} aria-expanded={expanded} aria-controls={panel} onClick={() => setOpen(expanded ? null : def.id)}>
                <span className={styles.caseName}>
                  {def.title}
                  <span className={styles.caseHook}>{def.hook}</span>
                </span>
                <span className={styles.caseMeta}>
                  <span>{FIELD_LABELS[def.field].name}</span>
                  <span>{t.list.meta(t.list.difficulty[def.difficulty], def.minutes)}</span>
                </span>
                <span className={styles.caseBest}>
                  <span className={styles.miniChain} data-done={!!best || undefined} aria-hidden="true">
                    {def.steps.map((s) => (
                      <span key={s.id} />
                    ))}
                  </span>
                  {running[def.id] ? (
                    <strong className={styles.running}>{t.list.running}</strong>
                  ) : best ? (
                    <Stars value={best.stars} size="sm" />
                  ) : (
                    <span>{t.list.fresh}</span>
                  )}
                  {best && <span>{t.list.best(best.score)}</span>}
                </span>
                <ChevronDown className={styles.chevron} aria-hidden="true" />
              </button>
            </h2>
            <div id={panel} className={styles.casePanel} hidden={!expanded}>
              <div className={styles.briefing}>
                <p className={styles.place}>{def.place}</p>
                {def.briefing.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <div className={styles.caseStart}>
                <ol className={styles.plan}>
                  {t.list.plan.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ol>
                <div className={styles.actions}>
                  <Button onClick={() => onOpen(def.id, false)}>{running[def.id] ? t.list.resume : best ? t.list.again : t.list.start}</Button>
                  {running[def.id] && (
                    <Button variant="ghost" onClick={() => onOpen(def.id, true)}>
                      {t.list.restart}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
