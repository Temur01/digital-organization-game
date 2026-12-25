import { Check, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { QUIZ_QUESTIONS } from '../content/quiz/questions';
import { daily } from '../content/uz/daily';
import { FIELD_LABELS } from '../content/uz/training';
import { playGameAudio } from '../game/audio/audioEvents';
import { Button } from '../ui/Button';
import type { DailySession } from './session';
import styles from './daily.module.css';

const t = daily.play;

interface Props {
  session: DailySession;
  onPick(choice: string): void;
  onNext(): void;
}

export function DailyPlay({ session, onPick, onNext }: Props) {
  const { items, index, answers, phase } = session;
  const item = items[index]!;
  const q = QUIZ_QUESTIONS.find((c) => c.id === item.id)!;
  const chosen = answers[item.id];
  const answered = phase === 'answered';
  const correct = chosen === q.correct;
  const question = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = answered ? feedback.current : question.current;
    el?.focus({ preventScroll: true });
    // jsdom’da scrollIntoView yo‘q
    el?.scrollIntoView?.({ block: answered ? 'nearest' : 'center' });
  }, [index, answered]);

  const choose = (id: string) => {
    if (answered) return;
    playGameAudio({ type: 'quizAnswer', correct: id === q.correct });
    onPick(id);
  };

  return (
    <div className={styles.play}>
      <div className={styles.progress}>
        <p>{t.progress(index + 1, items.length)}</p>
        <ol aria-hidden="true">
          {items.map((i, n) => (
            <li key={i.id} data-state={n < index || (n === index && answered) ? 'done' : n === index ? 'now' : 'next'} />
          ))}
        </ol>
      </div>
      <p className={styles.reason}>{t.reason[item.reason](FIELD_LABELS[item.field].name)}</p>
      <p className={styles.scenario}>{q.scenario}</p>
      <h2 ref={question} tabIndex={-1} className={styles.prompt}>
        {q.prompt}
      </h2>
      <ul className={styles.options} aria-label={t.options}>
        {item.order.map((id) => {
          const isRight = answered && id === q.correct;
          const isWrong = answered && id === chosen && !correct;
          return (
            <li key={id}>
              <button
                type="button"
                className={[isRight ? styles.right : '', isWrong ? styles.wrong : ''].join(' ')}
                aria-disabled={answered || undefined}
                aria-pressed={id === chosen}
                onClick={() => choose(id)}
              >
                <span className={styles.mark} aria-hidden="true">
                  {isRight ? <Check strokeWidth={3} /> : isWrong ? <X strokeWidth={3} /> : null}
                </span>
                <span>{q.options.find((o) => o.id === id)?.text}</span>
                {(isRight || isWrong) && <strong>{isRight ? t.rightAnswer : t.yourAnswer}</strong>}
              </button>
            </li>
          );
        })}
      </ul>
      {answered && (
        <section className={[styles.feedback, correct ? styles.feedbackRight : styles.feedbackWrong].join(' ')} aria-labelledby="daily-feedback">
          <h3 id="daily-feedback" ref={feedback} tabIndex={-1}>
            {correct ? <Check size="1.2em" strokeWidth={3} aria-hidden="true" /> : <X size="1.2em" strokeWidth={3} aria-hidden="true" />}
            {correct ? t.correct : t.wrong}
          </h3>
          <p role="status">{q.explanation}</p>
          {!correct && <p className={styles.muted}>{t.comesBack}</p>}
          <Button onClick={onNext}>{index + 1 < items.length ? t.next : t.finish}</Button>
        </section>
      )}
    </div>
  );
}
