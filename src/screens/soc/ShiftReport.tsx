import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { soc as t } from '../../content/uz/soc';
import { summarize, toneOf } from '../../soc/engine';
import { SHIFT_IDS, type Shift, type ShiftId, type SocState } from '../../soc/types';
import { Button } from '../../ui/Button';
import { TrainingPage } from '../../ui/ops/TrainingPage';
import { Stars } from '../../ui/Stars';
import styles from '../soc.module.css';
import { TONE_ICON } from './tone';
import { Explanation } from './Explanation';

interface Props {
  shift: Shift;
  state: SocState;
  onStart(id: ShiftId): void;
  onClose(): void;
}

export function ShiftReport({ shift, state, onStart, onClose }: Props) {
  const [open, setOpen] = useState<string[]>([]);
  const s = summarize(shift, state);
  const nextId = SHIFT_IDS[SHIFT_IDS.indexOf(shift.id) + 1];
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  return (
    <TrainingPage
      title={t.reportTitle(t.shifts[shift.id].name)}
      lead={t.reportLead(s.stars, s.defense, s.trust)}
      onBack={onClose}
      backLabel={t.backToShifts}
      aside={<Stars value={s.stars} size="lg" pop />}
    >
      <dl className={styles.totals}>
        <div className={styles.totalScore}>
          <dt>{t.score}</dt>
          <dd>
            {s.score} <small>{t.scoreOf(s.maxScore)}</small>
          </dd>
        </div>
        <div>
          <dt>{t.scoreDecisions}</dt>
          <dd>{s.score - s.timeBonus}</dd>
        </div>
        <div>
          <dt>{t.scoreTime}</dt>
          <dd>{s.timeBonus}</dd>
        </div>
        <div>
          <dt>{t.defense}</dt>
          <dd>
            <span aria-hidden="true">{s.defense}</span> <span className="visually-hidden">{t.outOf100(s.defense)}</span> <small aria-hidden="true">/ 100</small>
          </dd>
        </div>
        <div>
          <dt>{t.trust}</dt>
          <dd>
            <span aria-hidden="true">{s.trust}</span> <span className="visually-hidden">{t.outOf100(s.trust)}</span> <small aria-hidden="true">/ 100</small>
          </dd>
        </div>
      </dl>

      <section aria-labelledby="soc-handover">
        <h2 id="soc-handover">{t.handoverTitle}</h2>
        <p className={styles.handoverLead}>{t.handoverLead}</p>
        <div className={styles.handover}>
          <div className={styles.handoverHead} aria-hidden="true">
            <span />
            <span>{t.colAlert}</span>
            <span>{t.colYours}</span>
            <span>{t.colRight}</span>
            <span>{t.colPoints}</span>
          </div>
          <ul>
            {shift.alerts.map((a, i) => {
              const o = s.outcomes[i]!;
              const call = state.calls[a.id]!;
              const shown = open.includes(a.id);
              const tone = toneOf(o);
              const Icon = TONE_ICON[tone];
              return (
                <li key={a.id}>
                  <button type="button" aria-expanded={shown} onClick={() => toggle(a.id)}>
                    <span className={styles[`mark_${tone}`]}>
                      <Icon size="1.3rem" aria-hidden="true" />
                      <span className="visually-hidden">{t.status[tone]}.</span>
                    </span>
                    <span className={styles.handoverTitle}>{a.title}</span>
                    <span>
                      <small>{t.colYours}: </small>
                      {t.verdicts[call.verdict]}
                    </span>
                    <span>
                      <small>{t.colRight}: </small>
                      {t.verdicts[a.truth]}
                    </span>
                    <span className={styles.handoverPoints}>
                      <small>{t.colPoints}: </small>
                      {o.points.total}
                    </span>
                    <ChevronDown className={styles.chevron} size="1.1em" aria-hidden="true" />
                  </button>
                  {shown && <Explanation alert={a} call={call} opened={state.opened[a.id] ?? []} />}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <div className={styles.reportActions}>
        {nextId && <Button onClick={() => onStart(nextId)}>{t.nextShift}</Button>}
        <Button variant="secondary" onClick={() => onStart(shift.id)}>
          {t.again}
        </Button>
        <Button variant="ghost" onClick={onClose}>
          {t.backToShifts}
        </Button>
      </div>
    </TrainingPage>
  );
}
