import { ArrowDown, ArrowUp, CircleAlert, CircleCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { chainStatus, checkChain, MAX_CHECKS, moveStep, moveTarget, SCORING, startConclusion } from '../../cases/engine';
import { cases as t, stepClock, stepDay } from '../../content/uz/cases';
import { playGameAudio } from '../../game/audio/audioEvents';
import { burstAt } from '../../ui/anim';
import { Button } from '../../ui/Button';
import styles from '../cases.module.css';
import type { StageProps } from './CasePlay';
import { Reference } from './Reference';

export function ChainStage({ def, state, onChange }: StageProps) {
  const status = chainStatus(def, state);
  const open = status === 'open';
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const list = useRef<HTMLOListElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const focusAfterMove = useRef<{ id: string; dir: -1 | 1 } | null>(null);

  // Qator ko‘chganda fokus o‘sha qadamning tugmasida qoladi
  useEffect(() => {
    const target = focusAfterMove.current;
    focusAfterMove.current = null;
    if (!target) return;
    const find = (dir: number) => list.current?.querySelector<HTMLButtonElement>(`[data-move="${target.id}:${dir}"]:not([disabled])`);
    (find(target.dir) ?? find(-target.dir))?.focus();
  }, [state.order]);

  const move = (id: string, dir: -1 | 1) => {
    const to = moveTarget(state, id, dir);
    if (to < 0) return;
    focusAfterMove.current = { id, dir };
    setMessage(t.chain.moved(def.steps.find((s) => s.id === id)!.text, to + 1));
    onChange(moveStep(def, state, id, dir));
  };

  const check = () => {
    const after = checkChain(def, state);
    const result = chainStatus(def, after);
    playGameAudio({ type: 'quizAnswer', correct: result === 'solved' });
    if (result === 'solved') burstAt(list.current);
    setMessage('');
    onChange(after);
    if (result !== 'open') requestAnimationFrame(() => next.current?.focus());
  };

  const rows = open ? state.order.map((id) => def.steps.find((s) => s.id === id)!) : def.steps;
  const feedback =
    status === 'solved'
      ? t.chain.solved(SCORING.chain[state.checks - 1]!)
      : status === 'revealed'
        ? t.chain.revealed
        : state.checks > 0
          ? t.chain.partial(state.locked.length, def.steps.length)
          : '';

  return (
    <section>
      <h2 tabIndex={-1} data-stage-heading className={styles.question}>
        {t.chain.title}
      </h2>
      <p className={styles.help}>{t.chain.help}</p>

      <div className={[styles.split, styles.splitChain].join(' ')}>
        <div className={styles.sequence}>
          <p role="status" className={styles.feedback} data-status={status} data-empty={!feedback || undefined}>
            {feedback}
          </p>
          <ol ref={list} className={styles.steps} aria-label={t.chain.order}>
            {rows.map((step, i) => {
              const locked = state.locked.includes(step.id);
              const wrong = state.checks > 0 && !locked;
              const source = def.evidence.findIndex((e) => e.id === step.evidence);
              return (
                <li key={step.id} className={styles.step} data-locked={locked || !open || undefined}>
                  <span className={styles.stepNumber} aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className={styles.stepText}>
                    {step.text}
                    {!open && (
                      <small>
                        {stepDay(step.at)}, {stepClock(step.at)}
                      </small>
                    )}
                    {open && locked && (
                      <small>
                        <CircleCheck aria-hidden="true" /> {t.chain.locked}
                      </small>
                    )}
                    {open && wrong && (
                      <span className={styles.wrongRow}>
                        <small data-wrong>
                          <CircleAlert aria-hidden="true" /> {t.chain.wrong}
                        </small>
                        <button type="button" className={styles.sourceLink} onClick={() => setEvidenceId(step.evidence)}>
                          {t.chain.source(source + 1)}
                        </button>
                      </span>
                    )}
                  </span>
                  {open && !locked && (
                    <span className={styles.movers}>
                      <button
                        type="button"
                        data-move={`${step.id}:-1`}
                        aria-label={t.chain.up(step.text)}
                        disabled={moveTarget(state, step.id, -1) < 0}
                        onClick={() => move(step.id, -1)}
                      >
                        <ArrowUp aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        data-move={`${step.id}:1`}
                        aria-label={t.chain.down(step.text)}
                        disabled={moveTarget(state, step.id, 1) < 0}
                        onClick={() => move(step.id, 1)}
                      >
                        <ArrowDown aria-hidden="true" />
                      </button>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="visually-hidden" aria-live="polite">
            {message}
          </p>
          <div className={styles.stageFoot}>
            {open ? (
              <>
                <p>
                  {t.chain.tries(MAX_CHECKS - state.checks)}. {t.chain.worth(SCORING.chain[state.checks]!)}
                </p>
                <Button onClick={check}>{t.chain.check}</Button>
              </>
            ) : (
              <Button ref={next} onClick={() => onChange(startConclusion(def, state))}>
                {t.chain.toRoot}
              </Button>
            )}
          </div>
        </div>

        <Reference def={def} marked={state.marked} selected={evidenceId} onSelect={setEvidenceId} />
      </div>
    </section>
  );
}
