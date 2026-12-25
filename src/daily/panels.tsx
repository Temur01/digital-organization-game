import { Check, X } from 'lucide-react';
import { starPath } from '../achievements/girih';
import { useGameStore } from '../app/store';
import { QUIZ_QUESTIONS } from '../content/quiz/questions';
import { daily as t, formatDay, relativeDay, WEEKDAYS } from '../content/uz/daily';
import { FIELD_LABELS } from '../content/uz/training';
import { addDays } from '../progress/dates';
import { currentStreak, longestStreak } from '../progress/streak';
import type { ActivityBest } from '../types/activity';
import { Button } from '../ui/Button';
import { Stars } from '../ui/Stars';
import { calendarWeeks, type BookSummary, type CalendarDay } from './calendar';
import type { DailyItem } from './select';
import type { DailySession } from './session';
import styles from './daily.module.css';

export function TodayPanel({ items, resumeAt, onStart }: { items: DailyItem[]; resumeAt: number | null; onStart(): void }) {
  const weak = items.filter((i) => i.reason === 'weak' || i.reason === 'untried');
  const rows = [
    { count: items.filter((i) => i.reason === 'review').length, text: t.today.review },
    { count: weak.length, text: t.today.weak(weak.map((i) => FIELD_LABELS[i.field].name).join(', ')) },
    { count: items.filter((i) => i.reason === 'mix').length, text: t.today.mix },
  ].filter((r) => r.count > 0);
  return (
    <section className={styles.today} aria-labelledby="today-heading">
      <h2 id="today-heading">{t.today.heading}</h2>
      {rows.length ? (
        <ul className={styles.mixture}>
          {rows.map((r) => (
            <li key={r.text}>
              <strong>{r.count}</strong> <span>{r.text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>{t.today.empty}</p>
      )}
      <Button onClick={onStart} disabled={!rows.length}>
        {resumeAt ? t.today.resume(resumeAt, items.length) : t.today.start}
      </Button>
    </section>
  );
}

interface DoneProps {
  today: string;
  best?: ActivityBest;
  finished: DailySession | null;
  canPractice: boolean;
  onPractice(): void;
}

export function DonePanel({ today, best, finished, canPractice, onPractice }: DoneProps) {
  const practice = finished?.kind === 'practice';
  const right = finished?.items.filter((i) => QUIZ_QUESTIONS.find((q) => q.id === i.id)?.correct === finished.answers[i.id]).length ?? 0;
  return (
    <section className={styles.today} aria-labelledby="today-heading">
      <h2 id="today-heading">{practice ? t.practice.heading : t.done.heading}</h2>
      <div role="status">
        {practice ? (
          <p className={styles.score}>{t.practice.score(right, finished.items.length)}</p>
        ) : best ? (
          <>
            {best.stars > 0 && <Stars value={best.stars} size="lg" />}
            <p className={styles.score}>{t.done.score(best.score, best.maxScore)}</p>
          </>
        ) : (
          <p className={styles.score}>{t.done.noScore}</p>
        )}
      </div>
      {finished && <Review session={finished} today={today} />}
      <p>{t.done.next(formatDay(addDays(today, 1)))}</p>
      {canPractice && (
        <>
          <Button variant="secondary" onClick={onPractice}>
            {t.practice.button}
          </Button>
          <p className={styles.note}>{t.practice.note}</p>
        </>
      )}
    </section>
  );
}

function Review({ session, today }: { session: DailySession; today: string }) {
  const book = useGameStore((s) => s.progress.review);
  return (
    <ul className={styles.review} aria-label={t.summary.heading}>
      {session.items.map((item) => {
        const q = QUIZ_QUESTIONS.find((c) => c.id === item.id);
        if (!q) return null;
        const ok = session.answers[item.id] === q.correct;
        const card = book?.[item.id];
        const status = card ? t.summary.returns(relativeDay(card.due, today)) : item.reason === 'review' ? t.summary.left : t.summary.ok;
        return (
          <li key={item.id} data-ok={ok}>
            {ok ? <Check size="1.1em" strokeWidth={3} aria-hidden="true" /> : <X size="1.1em" strokeWidth={3} aria-hidden="true" />}
            <span className="visually-hidden">{ok ? t.play.correct : t.play.wrong}. </span>
            <span className={styles.scenarioLine}>{q.scenario}</span>
            <span className={styles.muted}>{status}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function StreakPanel({ days, today, stamp }: { days: string[] | undefined; today: string; stamp: boolean }) {
  const streak = currentStreak(days, today);
  const longest = longestStreak(days);
  const doneToday = !!days?.includes(today);
  return (
    <section className={styles.streak} aria-labelledby="streak-heading">
      <h2 id="streak-heading">{t.streak.heading}</h2>
      {streak > 0 && <p className={styles.streakCount}>{t.streak.days(streak)}</p>}
      <p>{doneToday ? t.streak.kept : streak > 0 ? t.streak.keep : longest > 0 ? t.streak.none : t.streak.first}</p>
      <table className={styles.calendar}>
        <caption>{t.streak.calendar}</caption>
        <thead>
          <tr>
            {WEEKDAYS.map((d) => (
              <th key={d.full} scope="col">
                <span aria-hidden="true">{d.short}</span>
                <span className="visually-hidden">{d.full}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {calendarWeeks(days, today).map((week) => (
            <tr key={week[0]!.day}>
              {week.map((d) => (
                <Day key={d.day} {...d} stamp={stamp && d.when === 'today'} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.legend}>
        <Mark /> {t.streak.legendDone}
      </p>
      {longest > streak && <p className={styles.muted}>{t.streak.longest(longest)}</p>}
    </section>
  );
}

const Mark = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <path d={starPath(50, 50, 49)} />
  </svg>
);

function Day({ day, done, when, stamp }: CalendarDay & { stamp: boolean }) {
  const status = when === 'future' ? '' : `, ${done ? t.streak.done : when === 'today' ? t.streak.today : t.streak.notDone}`;
  return (
    <td data-when={when} data-done={done || undefined} data-stamp={stamp || undefined} aria-current={when === 'today' ? 'date' : undefined}>
      {done && <Mark />}
      <span aria-hidden="true">{Number(day.slice(8))}</span>
      <span className="visually-hidden">
        {formatDay(day)}
        {status}
      </span>
    </td>
  );
}

export function BookPanel({ book, today }: { book: BookSummary; today: string }) {
  const rows = [...(book.dueNow ? [{ day: today, count: book.dueNow }] : []), ...book.upcoming];
  return (
    <section className={styles.book} aria-labelledby="book-heading">
      <div>
        <h2 id="book-heading">{t.book.heading}</h2>
        {book.total ? (
          <>
            <p className={styles.bookTotal}>{t.book.total(book.total)}</p>
            <p className={styles.muted}>{t.book.how}</p>
          </>
        ) : (
          <p className={styles.muted}>{t.book.empty}</p>
        )}
      </div>
      {book.total > 0 && (
        <table className={styles.schedule}>
          <thead>
            <tr>
              <th scope="col">{t.book.when}</th>
              <th scope="col">{t.book.count}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.day}>
                <th scope="row">{relativeDay(r.day, today)}</th>
                <td>{t.book.questions(r.count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
