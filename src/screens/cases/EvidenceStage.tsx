import { Check, CircleAlert, CircleCheck, CircleMinus, Flag, Square, type LucideIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { openEvidence, startChain, submitEvidence, toggleMark, verdictOf, type EvidenceVerdict } from '../../cases/engine';
import { cases as t } from '../../content/uz/cases';
import { playGameAudio } from '../../game/audio/audioEvents';
import { Button } from '../../ui/Button';
import styles from '../cases.module.css';
import { Artefact } from './Artefact';
import type { StageProps } from './CasePlay';
import { KIND_ICON } from './icons';

const VERDICT_ICON: Record<EvidenceVerdict, LucideIcon> = { hit: CircleCheck, miss: CircleAlert, extra: CircleMinus, clear: Check };

export function EvidenceStage({ def, state, onChange }: StageProps) {
  const [index, setIndex] = useState(() =>
    state.phase === 'evidence'
      ? Math.max(
          0,
          def.evidence.findIndex((e) => e.id === state.opened[state.opened.length - 1]),
        )
      : 0,
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const review = state.phase === 'review';
  const total = def.evidence.length;
  const item = def.evidence[index]!;
  const verdict = verdictOf(state, item);
  const marked = state.marked.includes(item.id);
  const unread = total - state.opened.length;

  const show = (i: number) => {
    setIndex(i);
    onChange(openEvidence(state, def.evidence[i]!.id));
  };
  const next = () => {
    show((index + 1) % total);
    heading.current?.focus();
  };
  const submit = () => {
    const done = submitEvidence(state);
    if (done === state) return;
    playGameAudio({ type: 'quizAnswer', correct: def.evidence.every((e) => ['hit', 'clear'].includes(verdictOf(done, e))) });
    // Avval xato qilingan dalil ko‘rsatiladi
    setIndex(
      Math.max(
        0,
        def.evidence.findIndex((e) => ['miss', 'extra'].includes(verdictOf(done, e))),
      ),
    );
    onChange(done);
  };

  const hits = def.evidence.filter((e) => verdictOf(state, e) === 'hit').length;
  const extras = def.evidence.filter((e) => verdictOf(state, e) === 'extra').length;
  const VerdictIcon = VERDICT_ICON[verdict];

  return (
    <section>
      <h2 tabIndex={-1} data-stage-heading className={styles.question}>
        {review ? t.evidence.reviewTitle(hits, def.evidence.filter((e) => e.relevant).length) : t.evidence.title}
      </h2>
      <p className={styles.help}>{review ? t.evidence.reviewHelp(extras) : t.evidence.help}</p>

      <div className={styles.split}>
        <ol className={styles.index} aria-label={t.evidence.list}>
          {def.evidence.map((e, i) => {
            const Icon = KIND_ICON[e.body.kind];
            const v = verdictOf(state, e);
            const Mark = VERDICT_ICON[v];
            const isMarked = state.marked.includes(e.id);
            const opened = state.opened.includes(e.id);
            const status = review ? t.evidence.verdict[v] : isMarked ? t.evidence.markedState : opened ? '' : t.evidence.unread;
            return (
              <li key={e.id}>
                <button
                  type="button"
                  className={styles.indexItem}
                  aria-current={i === index ? 'true' : undefined}
                  data-verdict={review ? v : undefined}
                  data-opened={opened || review || undefined}
                  onClick={() => show(i)}
                >
                  <span className="visually-hidden">
                    {t.evidence.item(i + 1, e.title)}
                    {status && `, ${status}`}
                  </span>
                  <Icon className={styles.indexIcon} aria-hidden="true" />
                  <span className={styles.indexTitle} aria-hidden="true">
                    <span className={styles.indexNumber}>{i + 1}</span>
                    <span className={styles.indexName}>
                      {e.title}
                      {review && <small>{status}</small>}
                    </span>
                  </span>
                  {review ? <Mark className={styles.indexMark} aria-hidden="true" /> : isMarked && <Flag className={styles.indexMark} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ol>

        <div className={styles.desk}>
          <h3 ref={heading} tabIndex={-1} className={styles.deskTitle}>
            {t.evidence.item(index + 1, item.title)}
          </h3>
          {review && (
            <div className={styles.verdict} data-verdict={verdict}>
              <VerdictIcon aria-hidden="true" />
              <p>
                <strong>{t.evidence.verdict[verdict]}.</strong> {item.why}
              </p>
            </div>
          )}
          <div className={styles.deskTop}>
            <Artefact key={item.id} body={item.body} showKeys={review && item.relevant} />
          </div>
          <div className={styles.deskFoot}>
            {!review && (
              <button type="button" className={styles.markButton} aria-pressed={marked} onClick={() => onChange(toggleMark(state, item.id))}>
                {marked ? <Flag aria-hidden="true" /> : <Square aria-hidden="true" />}
                {t.evidence.mark}
              </button>
            )}
            <Button variant="secondary" onClick={next}>
              {t.evidence.next}
            </Button>
          </div>
        </div>
      </div>

      <div className={styles.stageFoot}>
        {review ? (
          <Button onClick={() => onChange(startChain(state))}>{t.evidence.toChain}</Button>
        ) : (
          <>
            <p role="status">
              {t.evidence.progress(state.opened.length, total, state.marked.length)}.{' '}
              {state.marked.length === 0 ? t.evidence.needMark : unread > 0 && t.evidence.unreadLeft(unread)}
            </p>
            <Button disabled={state.marked.length === 0} onClick={submit}>
              {t.evidence.submit}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
