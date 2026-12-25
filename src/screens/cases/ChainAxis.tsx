import { Scissors } from 'lucide-react';
import { Fragment } from 'react';
import { chainNodes, gapBetween, type CaseState, type NodeState } from '../../cases/engine';
import type { CaseDef } from '../../cases/types';
import { cases as t, stepClock, stepDay } from '../../content/uz/cases';
import styles from '../cases.module.css';

interface Props {
  def: CaseDef;
  state: CaseState;
  /** Xulosada: chora shu qadamdan boshlab zanjirni uzadi */
  breaks?: string;
  /** Tor ekranda ustun bo‘lib, to‘liq matn bilan */
  full?: boolean;
}

function caption(state: CaseState, nodes: NodeState[]): string {
  const total = nodes.length;
  if (state.phase === 'evidence') return t.axis.caption.evidence(total);
  if (state.phase === 'review') return t.axis.caption.review(nodes.filter((n) => n === 'found').length, total);
  return nodes.every((n) => n === 'proven') ? t.axis.caption.done : t.axis.caption.chain(nodes.filter((n) => n === 'proven').length, total);
}

/** Vaqt o‘qidagi hujum zanjiri: isbotlangan halqalar ulanadi, chora esa uni uzadi */
export function ChainAxis({ def, state, breaks, full }: Props) {
  const nodes = chainNodes(def, state, breaks);
  return (
    <div className={styles.axisBox}>
      <ol className={[styles.axis, full ? styles.axisFull : ''].join(' ')} aria-label={t.axis.label}>
        {def.steps.map((step, i) => {
          const node = nodes[i]!;
          const known = node === 'proven' || node === 'stopped';
          const prev = def.steps[i - 1];
          const cutHere = step.id === breaks;
          const joined = known && (nodes[i - 1] === 'proven' || nodes[i - 1] === 'stopped');
          const gap = prev && gapBetween(prev.at, step.at);
          return (
            <li key={step.id} className={styles.axisItem} data-state={node}>
              {gap && (
                <span className={styles.axisLink} data-joined={(joined && !cutHere) || undefined} data-cut={cutHere || undefined} aria-hidden="true">
                  {cutHere ? <Scissors className={styles.cutIcon} /> : joined && <span className={styles.gap}>{t.axis.gap[gap.unit](gap.n)}</span>}
                </span>
              )}
              <span className={styles.axisNode} aria-hidden="true">
                {i + 1}
              </span>
              <span className={styles.axisText}>
                <span className="visually-hidden">
                  {t.axis.node(i + 1)}: {t.axis.state[node]}.{' '}
                </span>
                {known && (
                  <Fragment>
                    <span className={styles.axisTime}>
                      <span>{stepDay(step.at)}</span> <span>{stepClock(step.at)}</span>
                    </span>
                    <span className={styles.axisLabel}>{step.short}</span>
                  </Fragment>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      {!full && <p className={styles.axisCaption}>{caption(state, nodes)}</p>}
    </div>
  );
}
