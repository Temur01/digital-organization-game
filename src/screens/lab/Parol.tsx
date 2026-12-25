import { Dices, Eraser, Undo2 } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { MAX_CHIPS, PASSWORD_CHIPS, PASSWORD_TASKS, WORDS, type ChipGroup, type PasswordTask } from '../../content/lab/parol';
import { guessText, lab, timeText } from '../../content/uz/lab';
import { estimateFor, gradePassword, weakerOf } from '../../lab/grade';
import { axisPosition, crackSeconds, rollWords, type Attack, type PasswordEstimate } from '../../lab/password';
import { Button } from '../../ui/Button';
import { Choice } from './Choice';
import type { Experiment, StageProps } from './experiment';
import shared from './lab.module.css';
import styles from './parol.module.css';

const t = lab.parol;
const ATTACK_IDS: Attack[] = ['online', 'offline'];
const GROUPS: ChipGroup[] = ['personal', 'habit', 'words', 'random', 'extra'];

/** Qulf shtiftlari: har bir bo‘lak qo‘shgan variantlar (log10) balandlik bo‘lib ko‘rinadi */
export function Pins({ value }: { value: PasswordEstimate }) {
  return (
    <ul className={styles.pins}>
      {value.parts.map((p, i) => (
        <li key={i} data-weak={p.log < 3.5 || undefined}>
          <span className={styles.shaft} aria-hidden="true">
            <i style={{ '--h': Math.min(1, p.log / 10) } as CSSProperties} />
          </span>
          <b>{p.text}</b>
          <span className={styles.kind}>{t.kinds[p.kind][0]}</span>
          <span className={styles.count}>{guessText(p.log)}</span>
        </li>
      ))}
    </ul>
  );
}

export function TimeScale({ log, reused = false }: { log: number | null; reused?: boolean }) {
  return (
    <div className={styles.scale}>
      <h3>{t.scaleTitle}</h3>
      <div className={styles.axis}>
        {ATTACK_IDS.map((a) => {
          const seconds = log === null ? 0 : crackSeconds(reused ? 0 : log, a);
          return (
            <div key={a} className={styles.track}>
              <div className={styles.trackHead}>
                <span>
                  <strong>{t.attacks[a].name}</strong> <span className={styles.how}>{t.attacks[a].how}</span>
                </span>
                <strong className={styles.time}>{log === null ? '' : reused ? t.reused : timeText(seconds)}</strong>
              </div>
              <div className={styles.rail} aria-hidden="true">
                <i style={{ '--p': reused ? 0 : axisPosition(seconds) } as CSSProperties} data-empty={log === null || undefined} />
              </div>
            </div>
          );
        })}
        <ol className={styles.marks} aria-hidden="true">
          {t.landmarks.map((m) => (
            <li key={m.label} style={{ '--p': axisPosition(m.seconds) } as CSSProperties}>
              <span>{m.label}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Tray({ parts, onChange }: { parts: string[]; onChange(parts: string[]): void }) {
  const full = parts.length >= MAX_CHIPS;
  return (
    <div className={styles.tray}>
      {GROUPS.map((g) => (
        <div key={g} role="group" aria-label={t.groups[g]} className={styles.chipGroup}>
          <span aria-hidden="true">{t.groups[g]}</span>
          <div>
            {PASSWORD_CHIPS.filter((c) => c.group === g).map((c) => (
              <button key={c.id} type="button" className={styles.chip} disabled={full} onClick={() => onChange([...parts, c.text])}>
                {c.text}
              </button>
            ))}
          </div>
        </div>
      ))}
      {full && <p className={shared.note}>{t.full}</p>}
    </div>
  );
}

interface AssembledProps {
  parts: string[];
  onChange(parts: string[]): void;
  disabled?: boolean;
  /** Erkin tajribada yig‘ilgan parolni umumiy xulosa o‘qib beradi */
  live?: boolean;
  children?: ReactNode;
}

function Assembled({ parts, onChange, disabled, live, children }: AssembledProps) {
  return (
    <div className={styles.lock}>
      <div className={styles.lockHead}>
        <h3>{t.assembled}</h3>
        <div className={styles.tools}>
          {children}
          <Button variant="ghost" disabled={disabled || !parts.length} onClick={() => onChange(parts.slice(0, -1))}>
            <Undo2 size="1.1em" aria-hidden="true" /> {t.undo}
          </Button>
          <Button variant="ghost" disabled={disabled || !parts.length} onClick={() => onChange([])}>
            <Eraser size="1.1em" aria-hidden="true" /> {t.clear}
          </Button>
        </div>
      </div>
      <div className={styles.password} aria-live={live ? 'polite' : undefined}>
        {parts.length ? parts.join('') : <span>{t.empty}</span>}
      </div>
    </div>
  );
}

function Free() {
  const [parts, setParts] = useState<string[]>(['Malika', '1994', '!']);
  const [reused, setReused] = useState(false);
  const value = estimateFor(parts.join(''));
  const log = parts.length ? value.log : null;
  const text = (a: Attack) => (reused ? t.reused : timeText(crackSeconds(value.log, a)));
  const reasons = [...new Set(value.parts.map((p) => p.kind))];
  return (
    <>
      <p className={shared.warning}>{t.warning}</p>
      <div className={styles.bench}>
        <div className={styles.main}>
          <Assembled parts={parts} onChange={setParts}>
            <Button variant="ghost" onClick={() => setParts(rollWords(WORDS, 5, Math.random).flatMap((w, i) => (i ? ['-', w] : [w])))}>
              <Dices size="1.1em" aria-hidden="true" /> {t.dice}
            </Button>
          </Assembled>
          <Pins value={value} />
          <TimeScale log={log} reused={reused} />
          <div className={styles.why}>
            {reused ? (
              <p>{t.reusedNote}</p>
            ) : (
              <>
                <dl>
                  {reasons.map((k) => (
                    <div key={k}>
                      <dt>{t.kinds[k][0]}</dt>
                      <dd>{t.kinds[k][1]}</dd>
                    </div>
                  ))}
                </dl>
                <p className={shared.note}>
                  {t.pinHint} {t.note}
                </p>
              </>
            )}
          </div>
        </div>
        <div className={styles.side}>
          <p className={shared.note}>{t.owner}</p>
          <Tray parts={parts} onChange={setParts} />
          <label className={styles.reuse}>
            <input type="checkbox" checked={reused} onChange={(e) => setReused(e.target.checked)} />
            <span>{t.reuse}</span>
          </label>
        </div>
        <p role="status" className={styles.summary}>
          {log !== null && t.summary(text('online'), text('offline'))}
        </p>
      </div>
    </>
  );
}

type Answer = string[];

function Stage({ task, answer, onChange, settled }: StageProps<PasswordTask, Answer>) {
  if (task.type === 'build') {
    const value = estimateFor(answer.join(''));
    return (
      <div className={styles.bench} data-settled={settled || undefined}>
        <div className={styles.main}>
          <Assembled live parts={answer} onChange={onChange} disabled={settled} />
          {settled && (
            <>
              <Pins value={value} />
              <TimeScale log={value.log} />
            </>
          )}
        </div>
        {!settled && (
          <div className={styles.side}>
            <p className={shared.note}>
              {t.owner} {t.warning}
            </p>
            <Tray parts={answer} onChange={onChange} />
          </div>
        )}
      </div>
    );
  }
  if (task.type === 'weaker') {
    const weakest = weakerOf(task.options);
    return (
      <>
        <Choice
          legend={t.faster}
          mono
          stacked
          disabled={settled}
          value={answer}
          onChange={onChange}
          options={task.options.map((o) => ({
            value: o.text,
            label: o.text,
            mark: settled ? (o.text === weakest ? 'right' : answer.includes(o.text) ? 'wrong' : undefined) : undefined,
          }))}
        />
        {settled && (
          <div className={styles.versus}>
            {task.options.map((o) => {
              const value = estimateFor(o.text, []);
              return (
                <div key={o.text}>
                  <Pins value={value} />
                  <p>
                    {t.attacks.offline.name}: <strong>{timeText(crackSeconds(value.log, 'offline'))}</strong>
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <p className={styles.leak}>{t.leaked(task.leaked)}</p>
      <Choice
        legend={t.accounts}
        multi
        stacked
        disabled={settled}
        value={answer}
        onChange={onChange}
        options={task.accounts.map((a) => ({
          value: a.id,
          label: (
            <span className={styles.account}>
              {a.name} <code>{a.password}</code>
            </span>
          ),
          mark: !settled ? undefined : a.change === answer.includes(a.id) ? (a.change ? 'right' : undefined) : 'wrong',
        }))}
      />
    </>
  );
}

export const parol: Experiment<PasswordTask, Answer> = {
  id: 'parol',
  tasks: PASSWORD_TASKS,
  initial: () => [],
  ready: (_task, answer) => answer.length > 0,
  grade: gradePassword,
  outcome: (task, answer) => {
    if (task.type !== 'build') return '';
    const seconds = crackSeconds(estimateFor(answer.join('')).log, task.attack);
    return seconds < 1 ? t.goalInstant : t.goal(timeText(seconds));
  },
  Stage,
  Free,
};
