import { useEffect, useState } from 'react';
import { useGameStore } from '../app/store';
import { QUIZ_QUESTIONS } from '../content/quiz/questions';
import { daily as t } from '../content/uz/daily';
import { summarizeBook } from '../daily/calendar';
import { DailyPlay } from '../daily/DailyPlay';
import { buildDailySet, buildPracticeSet } from '../daily/select';
import { advance, checkAnswers, dailyResult, loadDailySession, pick, saveDailySession, startSession, type DailySession } from '../daily/session';
import { BookPanel, DonePanel, StreakPanel, TodayPanel } from '../daily/panels';
import styles from '../daily/daily.module.css';
import { dayKey } from '../progress/dates';
import { TrainingPage } from '../ui/ops/TrainingPage';

/** Sahifa tunda ochiq qolsa, qaytilganda sana yangilanadi */
function useToday(): string {
  const [today, setToday] = useState(() => dayKey());
  useEffect(() => {
    const refresh = () => setToday(dayKey());
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return today;
}

export function DailyScreen() {
  const today = useToday();
  const review = useGameStore((s) => s.progress.review);
  const mastery = useGameStore((s) => s.progress.mastery);
  const days = useGameStore((s) => s.progress.dailyDays);
  const best = useGameStore((s) => s.progress.activities?.[`daily:${today}`]);
  const finishActivity = useGameStore((s) => s.finishActivity);
  const recordAnswers = useGameStore((s) => s.recordAnswers);
  const doneToday = !!days?.includes(today);

  const [session, setSession] = useState<DailySession | null>(() => loadDailySession(dayKey(), QUIZ_QUESTIONS));
  const [playing, setPlaying] = useState(() => !!session && session.phase !== 'done');
  const [justDone, setJustDone] = useState(false);

  useEffect(() => saveDailySession(session), [session]);

  const start = (kind: DailySession['kind']) => {
    const input = { pool: QUIZ_QUESTIONS, review, mastery, day: today };
    const items = kind === 'daily' ? buildDailySet(input) : buildPracticeSet(input, Math.random);
    if (!items.length) return;
    setSession(startSession(kind, today, items));
    setJustDone(false);
    setPlaying(true);
  };

  const next = () => {
    if (!session) return;
    const moved = advance(session);
    if (moved === session) return;
    if (moved.phase !== 'done') return setSession(moved);

    const now = new Date();
    // Yarim tundan o‘tib tugasa ham, natija boshlangan kunniki: ertangi mashq o‘z o‘rnida qoladi
    const day = moved.day;
    const checked = checkAnswers(moved, QUIZ_QUESTIONS);
    const counted = useGameStore.getState().progress.dailyDays?.includes(day);
    if (moved.kind === 'daily' && !counted) finishActivity(dailyResult(checked, day, now));
    recordAnswers(checked);
    setSession(moved);
    setJustDone(moved.kind === 'daily');
    setPlaying(false);
  };

  const active = session && session.phase !== 'done' && (session.kind === 'practice' || !doneToday) ? session : null;
  if (playing && active) {
    return (
      <TrainingPage
        key="play"
        title={active.kind === 'practice' ? t.practiceTitle : t.title}
        backLabel={t.back}
        onBack={() => {
          if (active.kind === 'practice') setSession(null);
          setPlaying(false);
        }}
      >
        <DailyPlay session={active} onPick={(choice) => setSession(pick(active, choice))} onNext={next} />
      </TrainingPage>
    );
  }

  const book = summarizeBook(review, QUIZ_QUESTIONS, today);
  const finished = session?.phase === 'done' && session.day === today ? session : null;
  return (
    <TrainingPage key="overview" title={t.title} lead={t.lead}>
      <div className={styles.desk}>
        {doneToday ? (
          <DonePanel today={today} best={best} finished={finished} canPractice={book.total > 0} onPractice={() => start('practice')} />
        ) : (
          <TodayPanel
            items={active?.items ?? buildDailySet({ pool: QUIZ_QUESTIONS, review, mastery, day: today })}
            resumeAt={active ? active.index + 1 : null}
            onStart={() => (active ? setPlaying(true) : start('daily'))}
          />
        )}
        <StreakPanel days={days} today={today} stamp={justDone} />
        <BookPanel book={book} today={today} />
      </div>
    </TrainingPage>
  );
}
