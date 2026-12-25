import { ChevronDown, ChevronUp, ChevronsUp } from 'lucide-react';
import { useRef, type KeyboardEvent } from 'react';
import { soc as t } from '../../content/uz/soc';
import { outcomeOf, toneOf } from '../../soc/engine';
import type { Severity, Shift, SocState } from '../../soc/types';
import styles from '../soc.module.css';
import { TONE_ICON } from './tone';

const SEVERITY_ICON = { low: ChevronDown, medium: ChevronUp, high: ChevronsUp } satisfies Record<Severity, unknown>;
const KEYS: Record<string, number> = { ArrowDown: 1, j: 1, ArrowUp: -1, k: -1 };

export function SeverityTag({ value }: { value: Severity }) {
  const Icon = SEVERITY_ICON[value];
  return (
    <span className={[styles.severity, styles[`severity_${value}`]].join(' ')}>
      <Icon size="1em" aria-hidden="true" />
      <span className="visually-hidden">{t.severityLabel(t.severity[value])}</span>
      <span aria-hidden="true">{t.severity[value]}</span>
    </span>
  );
}

interface Props {
  shift: Shift;
  state: SocState;
  /** Klaviatura bilan yurganda fokus navbatda qoladi */
  onMove(id: string): void;
  onOpen(id: string): void;
}

export function AlertQueue({ shift, state, onMove, onOpen }: Props) {
  const list = useRef<HTMLUListElement>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const at = shift.alerts.findIndex((a) => a.id === state.selected);
    const step = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? shift.alerts.length - 1 : step ? at + step : null;
    if (to === null) return;
    e.preventDefault();
    const target = shift.alerts[to];
    if (!target) return;
    onMove(target.id);
    list.current?.querySelectorAll<HTMLButtonElement>('button')[to]?.focus();
  };

  return (
    <section className={[styles.pane, styles.queue].join(' ')} aria-labelledby="soc-queue">
      <div className={styles.paneHead}>
        <h2 id="soc-queue">{t.queueTitle}</h2>
        <p>{t.queueDone(Object.keys(state.calls).length, shift.alerts.length)}</p>
      </div>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- tugmalar orasida yurish, amal tugmalarning o‘zida */}
      <ul ref={list} onKeyDown={onKeyDown}>
        {shift.alerts.map((a) => {
          const call = state.calls[a.id];
          const tone = call && toneOf(outcomeOf(a, call));
          const Icon = tone && TONE_ICON[tone];
          const selected = a.id === state.selected;
          return (
            <li key={a.id}>
              <button
                type="button"
                tabIndex={selected ? 0 : -1}
                aria-current={selected || undefined}
                className={call ? styles.done : ''}
                onClick={() => onOpen(a.id)}
              >
                <span className={styles.queueTitle}>{a.title}</span>
                <span className={styles.queueMeta}>
                  <SeverityTag value={a.severity} />
                  <span className={styles.queueSource}>{a.source}</span>
                  {tone && Icon ? (
                    <span className={styles[`mark_${tone}`]}>
                      <Icon size="1em" aria-hidden="true" /> {t.status[tone]}
                    </span>
                  ) : (
                    <time>{a.time}</time>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className={styles.keys}>
        {t.queueKeys} <kbd>↑</kbd> <kbd>↓</kbd> {t.queueKeysOr} <kbd>K</kbd> <kbd>J</kbd>
      </p>
    </section>
  );
}
