import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { companyConfig } from '../app/config';
import { useReducedMotion, useScreenHeading } from '../app/hooks';
import { useGameStore } from '../app/store';
import { MYTHS } from '../content/quiz/myths';
import { QUIZ_QUESTIONS, type QuizQuestion } from '../content/quiz/questions';
import { THREAT_KINDS, THREATS, type ThreatItem, type ThreatKind } from '../content/quiz/threats';
import { quiz, range as t } from '../content/uz/extra';
import { playGameAudio } from '../game/audio/audioEvents';
import { SPECIES, type Species } from '../game/three/creatures';
import { createRange, type Range, type RangeEvents, type RangeTarget } from '../game/three/shootingRange';
import { answerQuestion, buildQuizResult, createQuizSession, currentQuestion, nextQuestion, pointsFor, type QuizResult } from '../quiz/engine';
import { buildHuntResult, createHunt, HUNT_ID, huntAnswers, huntMistakes, judge, startWave, WAVE_PACE, type HuntState } from '../quiz/hunt';
import { celebrate } from '../ui/anim';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import shared from './extra.module.css';
import styles from './shooting.module.css';

type ModeId = keyof typeof t.modes;
interface Mistake {
  id: string;
  icon: string;
  title: string;
  answer: string;
  why: string;
}
interface Summary {
  mode: ModeId;
  result: QuizResult;
  record: boolean;
  mistakes: Mistake[];
}

const QUESTION_MODES: Record<'answers' | 'myths', { id: string; pool: QuizQuestion[]; count: number }> = {
  answers: { id: 'nishon-javob-v1', pool: QUIZ_QUESTIONS, count: 8 },
  myths: { id: 'nishon-afsona-v1', pool: MYTHS, count: 10 },
};
/** Tahdid turi → ichidan chiqadigan jonzot */
const CREATURE_OF: Record<ThreatKind, Species> = { message: 'phisher', file: 'trojan', web: 'worm', call: 'spy', habit: 'virus' };
const quizIdOf = (mode: ModeId) => (mode === 'hunt' ? HUNT_ID : QUESTION_MODES[mode].id);
const threatMistake = (i: ThreatItem): Mistake => ({
  id: i.id,
  icon: THREAT_KINDS[i.kind].icon,
  title: i.text,
  answer: i.threat ? t.isBad : t.isSafe,
  why: i.why,
});

export function ShootingScreen() {
  const [mode, setMode] = useState<ModeId | null>(null);
  const [round, setRound] = useState(0);
  const [summary, setSummary] = useState<Summary | null>(null);
  const finishQuiz = useGameStore((s) => s.finishQuiz);

  const start = (next: ModeId) => {
    setSummary(null);
    setMode(next);
    setRound((n) => n + 1);
  };
  const finish = (result: QuizResult, mistakes: Mistake[]) => {
    if (!mode) return;
    const best = useGameStore.getState().progress.quizBests?.[result.quizId] ?? 0;
    // Vaqt va qurilmaga bog‘liq mashq: reytingga qo‘shilmaydi
    finishQuiz(result, true);
    setSummary({ mode, result, mistakes, record: result.score > best });
    setMode(null);
  };

  if (summary) return <RangeResult {...summary} onAgain={() => start(summary.mode)} onOther={() => setSummary(null)} />;
  if (mode === 'hunt') return <HuntPlay key={round} onFinish={finish} onExit={() => setMode(null)} />;
  if (mode) return <QuestionPlay key={round} mode={mode} onFinish={finish} onExit={() => setMode(null)} />;
  return <RangeIntro onStart={start} />;
}

function RangeIntro({ onStart }: { onStart(mode: ModeId): void }) {
  const heading = useScreenHeading<HTMLHeadingElement>();
  const bests = useGameStore((s) => s.progress.quizBests);
  const openAux = useGameStore((s) => s.openAux);
  return (
    <main className={shared.page}>
      <section className={shared.card}>
        <div className={styles.banner}>
          <RangeBanner />
          <div className={styles.bannerText}>
            <span className={shared.pill}>🎯 {t.eyebrow}</span>
            <h1 ref={heading} tabIndex={-1} className={shared.heroHeading}>
              {t.heading}
            </h1>
            <p>{t.lead}</p>
          </div>
        </div>
        <h2 id="modes-heading" className={shared.packsHeading}>
          {t.choose}
        </h2>
        <ul className={styles.modes} aria-labelledby="modes-heading">
          {(Object.keys(t.modes) as ModeId[]).map((id) => {
            const best = bests?.[quizIdOf(id)] ?? 0;
            return (
              <li key={id}>
                <button type="button" className={[styles.mode, styles[`mode_${id}`]].join(' ')} onClick={() => onStart(id)}>
                  <span className={styles.modeIcon} aria-hidden="true">
                    <span>{t.modes[id].icon}</span>
                  </span>
                  <strong>{t.modes[id].title}</strong>
                  <span>{t.modes[id].text}</span>
                  <span className={styles.modeMeta}>
                    {t.modes[id].meta}
                    {best > 0 && <b>🏅 {t.best(best)}</b>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <ul className={styles.controls}>
          {t.controls.map(([key, text]) => (
            <li key={key}>
              <kbd>{key}</kbd> {text}
            </li>
          ))}
        </ul>
        <div className={shared.row}>
          <Button variant="ghost" onClick={() => openAux('quiz')}>
            ← {t.toQuizzes}
          </Button>
        </div>
      </section>
    </main>
  );
}

/** Kirish sahifasidagi jonli manzara: bezak, shuning uchun WebGL bo‘lmasa shunchaki ko‘rinmaydi */
function RangeBanner() {
  const host = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion(useGameStore((s) => s.progress.settings.reducedMotion));
  useEffect(() => {
    if (!host.current) return;
    const scene = createRange(host.current, { onHit: () => {}, onPass: () => {}, onShot: () => {} }, reducedMotion, true);
    return () => scene?.dispose();
  }, [reducedMotion]);
  return <div ref={host} className={styles.bannerScene} aria-hidden="true" />;
}

/** Sahnani bir marta yaratadi; hodisalar doim oxirgi ishlovchiga boradi */
function useRange(enabled: boolean, paused: boolean, handlers: Pick<RangeEvents, 'onHit' | 'onPass'>, onFail: () => void) {
  const host = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState<Range | null>(null);
  const latest = useRef({ ...handlers, onFail });
  latest.current = { ...handlers, onFail };
  const reducedMotion = useReducedMotion(useGameStore((s) => s.progress.settings.reducedMotion));

  useEffect(() => {
    if (!enabled || !host.current) return;
    const created = createRange(
      host.current,
      {
        onHit: (id) => latest.current.onHit(id),
        onPass: (id) => latest.current.onPass(id),
        onShot: () => playGameAudio({ type: 'shot' }),
      },
      reducedMotion,
    );
    if (!created) {
      latest.current.onFail();
      return;
    }
    setRange(created);
    return () => {
      setRange(null);
      created.dispose();
    };
  }, [enabled, reducedMotion]);

  useEffect(() => range?.setPaused(paused), [range, paused]);

  useEffect(() => {
    if (!range || paused) return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !Number.isInteger(n) || n < 1 || n > 4) return;
      e.preventDefault();
      range.shootSlot(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [range, paused]);

  return { host, range };
}

function useListMode(): [boolean, (v: boolean) => void] {
  const setting = useGameStore((s) => s.progress.settings.listMode);
  return useState<boolean>(setting);
}

type Pip = 'ok' | 'bad' | 'open';

interface FrameProps {
  title: string;
  progress: string;
  score: number;
  streak: number;
  /** Har nishon yoki savol natijasi, tartib bilan */
  pips: Pip[];
  /** Oxirgi xato kaliti: o‘zgarsa, ekran cheti qizil chaqnaydi */
  miss: string | null;
  list: boolean;
  onList(v: boolean): void;
  paused: boolean;
  onPause(v: boolean): void;
  onExit(): void;
  host: RefObject<HTMLDivElement>;
  header?: ReactNode;
  children?: ReactNode;
}

function RangeFrame({ title, progress, score, streak, pips, miss, list, onList, paused, onPause, onExit, host, header, children }: FrameProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !paused) onPause(true);
    };
    const onHide = () => document.hidden && onPause(true);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [paused, onPause]);

  return (
    <main className={[styles.play, list ? styles.playList : ''].join(' ')}>
      <div className={styles.bar}>
        <div className={styles.barTitle}>
          <strong>{title}</strong>
          <span>{progress}</span>
        </div>
        <span className={styles.stat}>
          {streak >= 2 && (
            <span className={styles.streak} key={streak}>
              🔥 {quiz.streak(streak)}
            </span>
          )}
          <span className={shared.scorePill}>⭐ {score}</span>
        </span>
        <Button variant="secondary" onClick={() => onList(!list)}>
          <span aria-hidden="true">{list ? '🎯' : '☰'}</span> <span className={styles.barLabel}>{list ? t.sceneMode : t.listMode}</span>
        </Button>
        <Button variant="secondary" onClick={() => onPause(true)}>
          <span aria-hidden="true">⏸</span> <span className={styles.barLabel}>{t.pause}</span>
        </Button>
      </div>
      <div className={styles.pips} role="img" aria-label={t.stageProgress(pips.filter((p) => p === 'ok').length, pips.filter((p) => p === 'bad').length)}>
        {pips.map((p, i) => (
          <span key={i} className={styles[`pip_${p}`]} />
        ))}
      </div>
      {header}
      <div className={styles.stage}>
        {!list && <div ref={host} className={styles.canvas} />}
        {!list && <Combo streak={streak} />}
        {!list && miss && <div key={miss} className={styles.miss} aria-hidden="true" />}
        {children}
      </div>
      {paused && (
        <Modal title={t.paused} onEscape={() => onPause(false)}>
          <div className={shared.row}>
            <Button variant="ghost" onClick={onExit}>
              {t.exit}
            </Button>
            <Button autoFocusTarget onClick={() => onPause(false)}>
              {t.resume}
            </Button>
          </div>
        </Modal>
      )}
    </main>
  );
}

/** Kombo ko‘rsatkichi: keyingi to‘g‘ri zarba necha ball berishi. Ekran o‘qigich uchun seriya yuqori panelda aytiladi */
function Combo({ streak }: { streak: number }) {
  return (
    <div className={[styles.combo, streak >= 3 ? styles.comboHot : ''].join(' ')} aria-hidden="true">
      <span className={styles.comboCount} key={streak}>
        ×{streak}
      </span>
      <span className={styles.comboBody}>
        <b>{t.combo}</b>
        <span className={styles.comboBar}>
          {[1, 2, 3, 4, 5].map((n) => (
            <i key={n} className={streak >= n ? styles.comboOn : undefined} />
          ))}
        </span>
        <small>{t.nextPoints(pointsFor(streak + 1))}</small>
      </span>
    </div>
  );
}

interface PlayProps {
  onFinish(result: QuizResult, mistakes: Mistake[]): void;
  onExit(): void;
}

function HuntPlay({ onFinish, onExit }: PlayProps) {
  const practise = useGameStore((s) => s.practise);
  const [state, setState] = useState(() => createHunt(THREATS));
  const [list, setList] = useListMode();
  const [paused, setPaused] = useState(false);
  const [lastId, setLastId] = useState<string | null>(null);
  const live = useRef<HuntState>(state);
  const wave = state.waves[state.wave]!;
  const playing = state.phase === 'wave';

  const decide = (id: string, shot: boolean) => {
    const next = judge(live.current, id, shot);
    if (next === live.current) return;
    live.current = next;
    const correct = next.verdicts[id]!.correct;
    // Xavfsiz nishon jimgina o‘tadi: tovush faqat harakat yoki xato uchun
    if (shot || !correct) playGameAudio({ type: 'quizAnswer', correct });
    const target = wave.find((i) => i.id === id)!;
    // Jonzot faqat qarordan keyin ko‘rinadi: nishonlar oldindan bir xil
    range?.feedback(id, correct, { points: next.verdicts[id]!.points, hidden: target.threat ? CREATURE_OF[target.kind] : undefined });
    setLastId(id);
    setState(next);
  };
  const { host, range } = useRange(!list, paused, { onHit: (id) => decide(id, true), onPass: (id) => decide(id, false) }, () => setList(true));

  // To‘lqin boshida (yoki ro‘yxatdan 3D ga qaytganda) faqat hali baholanmagan nishonlar uchadi
  useEffect(() => {
    if (!range || !playing) return;
    const targets = live.current.waves[state.wave]!.filter((i) => !live.current.verdicts[i.id]);
    range.setTheme(state.wave);
    range.launchWave(
      targets.map((i): RangeTarget => ({ id: i.id, text: i.text, tag: `${THREAT_KINDS[i.kind].icon} ${THREAT_KINDS[i.kind].label}` })),
      WAVE_PACE[state.wave]!,
    );
  }, [range, playing, state.wave]);

  const begin = () => {
    live.current = startWave(live.current);
    setLastId(null);
    setState(live.current);
  };
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    practise(huntAnswers(live.current));
    onFinish(buildHuntResult(live.current), huntMistakes(live.current).map(threatMistake));
  };

  const judged = wave.filter((i) => state.verdicts[i.id]).length;
  const last = lastId ? wave.find((i) => i.id === lastId) : undefined;
  const verdict = last && state.verdicts[last.id];
  const pending = wave.find((i) => !state.verdicts[i.id]);
  const waveMistakes = huntMistakes(state, wave);
  const results = Object.entries(state.verdicts).filter(([id]) => wave.some((i) => i.id === id));
  const pips = wave.map((_, i): Pip => (results[i] ? (results[i][1].correct ? 'ok' : 'bad') : 'open'));

  return (
    <RangeFrame
      title={t.modes.hunt.title}
      progress={`${t.wave(state.wave + 1, state.waves.length)} · ${judged} / ${wave.length}`}
      score={state.score}
      streak={state.streak}
      pips={pips}
      miss={playing && verdict && !verdict.correct ? lastId : null}
      list={list}
      onList={setList}
      paused={paused}
      onPause={setPaused}
      onExit={onExit}
      host={host}
    >
      {playing && !list && (
        <div key={state.wave} className={styles.waveBanner} aria-hidden="true">
          {t.waveTitle(state.wave + 1)}
        </div>
      )}
      {!playing ? (
        <WaveCard
          key={state.phase + state.wave}
          title={state.phase === 'ready' ? t.modes.hunt.title : t.waveTitle(state.wave + 1)}
          action={state.phase === 'done' ? quiz.finish : t.waveStart}
          onAction={state.phase === 'done' ? finish : begin}
        >
          {state.phase === 'ready' ? (
            <>
              <p>{t.huntRule}</p>
              <p className={shared.muted}>{t.domainHint(companyConfig.domain)}</p>
            </>
          ) : (
            <>
              <p className={styles.waveScore}>{t.waveResult(wave.length - waveMistakes.length, wave.length)}</p>
              {waveMistakes.length > 0 && <MistakeList items={waveMistakes.map(threatMistake)} />}
              {state.phase === 'break' && <p className={shared.muted}>{t.faster}</p>}
            </>
          )}
        </WaveCard>
      ) : (
        list &&
        pending && (
          <section className={styles.listCard}>
            <p className={shared.muted}>{t.listNote}</p>
            <h1 className={styles.listText} aria-live="polite">
              <span aria-hidden="true">{THREAT_KINDS[pending.kind].icon}</span> {pending.text}
            </h1>
            <p>{t.isThreat}</p>
            <div className={shared.row}>
              <Button variant="secondary" onClick={() => decide(pending.id, true)}>
                🎯 {t.shoot}
              </Button>
              <Button variant="secondary" onClick={() => decide(pending.id, false)}>
                ↪ {t.pass}
              </Button>
            </div>
          </section>
        )
      )}
      <div className={styles.feed} role="status">
        {playing && last && verdict && (
          <p key={last.id} className={verdict.correct ? styles.feedOk : styles.feedBad}>
            <strong>
              {verdict.correct ? '✅' : '❌'}{' '}
              {last.threat ? (verdict.shot ? t.verdict.threatShot : t.verdict.threatPassed) : verdict.shot ? t.verdict.safeShot : t.verdict.safePassed}
            </strong>{' '}
            {last.text}
            {!verdict.correct && <span>{last.why}</span>}
          </p>
        )}
      </div>
    </RangeFrame>
  );
}

function WaveCard({ title, action, onAction, children }: { title: string; action: string; onAction(): void; children: ReactNode }) {
  const heading = useScreenHeading<HTMLHeadingElement>();
  return (
    <section className={styles.waveCard}>
      <h1 ref={heading} tabIndex={-1}>
        {title}
      </h1>
      {children}
      <Button className={shared.bigCta} onClick={onAction}>
        {action} →
      </Button>
    </section>
  );
}

function QuestionPlay({ mode, onFinish, onExit }: PlayProps & { mode: 'answers' | 'myths' }) {
  const recordAnswers = useGameStore((s) => s.recordAnswers);
  const config = QUESTION_MODES[mode];
  const [state, setState] = useState(() => createQuizSession(config.pool, config.count, Math.random, Date.now(), config.id));
  const [list, setList] = useListMode();
  const [paused, setPaused] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const live = useRef(state);
  live.current = state;
  const sq = currentQuestion(state)!;
  const q = sq.question;
  const answer = state.answers[q.id];

  const choose = useCallback((id: string) => {
    const next = answerQuestion(live.current, id);
    if (next === live.current) return;
    live.current = next;
    setState(next);
    playGameAudio({ type: 'quizAnswer', correct: !!next.answers[currentQuestion(next)!.question.id]?.correct });
  }, []);
  const { host, range } = useRange(!list, paused, { onHit: choose, onPass: () => {} }, () => setList(true));

  // Rejimning o‘z rangi: javoblar — firuza, afsonalar — binafsha
  useEffect(() => range?.setTheme(mode === 'myths' ? 1 : 0), [range, mode]);

  useEffect(() => {
    range?.showBoard(sq.options.map((o) => ({ id: o.id, text: o.text })));
    range?.setRival(SPECIES[state.index % SPECIES.length]!);
  }, [range, sq.options, state.index]);

  useEffect(() => {
    if (!range || !answer) return;
    for (const o of sq.options) range.mark(o.id, o.id === q.correct ? 'good' : o.id === answer.choice ? 'bad' : 'dim');
    range.feedback(answer.choice, answer.correct, { points: answer.points });
    range.rivalReact(answer.correct);
  }, [range, answer, sq.options, q.correct]);

  useEffect(() => {
    if (answer) nextButton.current?.focus();
    else heading.current?.focus();
  }, [answer, state.index]);

  const goNext = () => {
    const next = nextQuestion(state);
    if (next.phase !== 'done') return setState(next);
    recordAnswers(
      next.questions.map(({ question: q }) => ({ questionId: q.id, topic: q.topic, correct: !!next.answers[q.id]?.correct })),
      mode === 'answers',
    );
    const mistakes = next.questions
      .filter((x) => !next.answers[x.question.id]?.correct)
      .map(({ question }) => ({
        id: question.id,
        icon: question.icon,
        title: question.scenario,
        answer: question.options.find((o) => o.id === question.correct)!.text,
        why: question.explanation,
      }));
    onFinish(buildQuizResult(next), mistakes);
  };

  return (
    <RangeFrame
      title={t.modes[mode].title}
      progress={quiz.question(state.index + 1, state.questions.length)}
      score={state.score}
      streak={state.streak}
      pips={state.questions.map((x): Pip => (state.answers[x.question.id] ? (state.answers[x.question.id]!.correct ? 'ok' : 'bad') : 'open'))}
      miss={answer && !answer.correct ? q.id : null}
      list={list}
      onList={setList}
      paused={paused}
      onPause={setPaused}
      onExit={onExit}
      host={host}
      header={
        <header className={styles.question}>
          <span className={styles.questionIcon} aria-hidden="true">
            {q.icon}
          </span>
          <div>
            <p>{q.scenario}</p>
            <h1 ref={heading} tabIndex={-1}>
              {q.prompt}
            </h1>
          </div>
        </header>
      }
    >
      {list && (
        <ul className={[shared.options, styles.listOptions].join(' ')}>
          {sq.options.map((o, i) => (
            <li key={o.id}>
              <button
                type="button"
                className={[
                  shared.option,
                  answer && o.id === q.correct ? shared.optionCorrect : '',
                  answer?.choice === o.id && !answer.correct ? shared.optionWrong : '',
                ].join(' ')}
                disabled={!!answer}
                onClick={() => choose(o.id)}
              >
                <span className={shared.letter} aria-hidden="true">
                  {i + 1}
                </span>
                <span>{o.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {answer && (
        <div className={[styles.explain, answer.correct ? styles.feedOk : styles.feedBad].join(' ')}>
          <div role="status">
            <strong>{answer.correct ? `✅ ${quiz.correct} ${quiz.points(answer.points)}` : `❌ ${quiz.wrong}`}</strong>
            {!answer.correct && (
              <p>
                {quiz.rightAnswer}: <b>{q.options.find((o) => o.id === q.correct)!.text}</b>
              </p>
            )}
            <p>{q.explanation}</p>
          </div>
          <Button ref={nextButton} onClick={goNext}>
            {state.index === state.questions.length - 1 ? quiz.finish : t.next} →
          </Button>
        </div>
      )}
    </RangeFrame>
  );
}

function MistakeList({ items }: { items: Mistake[] }) {
  return (
    <ul className={shared.reviewList}>
      {items.map((m) => (
        <li key={m.id}>
          <p className={shared.reviewQ}>
            <span aria-hidden="true">{m.icon}</span> {m.title}
          </p>
          <p className={shared.reviewOk}>
            {quiz.rightAnswer}: {m.answer}
          </p>
          <p className={shared.muted}>{m.why}</p>
        </li>
      ))}
    </ul>
  );
}

function RangeResult({ mode, result, record, mistakes, onAgain, onOther }: Summary & { onAgain(): void; onOther(): void }) {
  const heading = useScreenHeading<HTMLHeadingElement>();
  const pct = useMemo(() => Math.round((result.correct / result.total) * 100), [result]);
  useEffect(() => {
    if (pct < 70) return;
    const id = window.setTimeout(() => celebrate(pct >= 90 ? 'big' : 'small'), 400);
    return () => window.clearTimeout(id);
  }, [pct]);
  return (
    <main className={shared.page}>
      <section className={shared.card}>
        <span className={shared.pill}>
          {t.modes[mode].icon} {t.modes[mode].title}
        </span>
        <h1 ref={heading} tabIndex={-1} className={shared.heroHeading}>
          {quiz.resultTitle(pct)}
        </h1>
        <p className={styles.finalScore}>
          <strong>{result.score}</strong> {quiz.scoreLabel}
        </p>
        <div className={[shared.resultChips, styles.chips].join(' ')}>
          <span>✅ {quiz.correctCount(result.correct, result.total)}</span>
          <span>🔥 {quiz.bestStreak(result.bestStreak)}</span>
          {record && <span className={shared.recordChip}>🏅 {quiz.newRecord}</span>}
        </div>
        <p className={shared.muted}>{t.saved}</p>
        <h2>{t.mistakes}</h2>
        {mistakes.length === 0 ? <p className={shared.muted}>{quiz.noMistakes}</p> : <MistakeList items={mistakes} />}
        <div className={shared.row}>
          <Button variant="ghost" onClick={onOther}>
            ← {t.other}
          </Button>
          <Button className={shared.bigCta} onClick={onAgain}>
            ↻ {t.again}
          </Button>
        </div>
      </section>
    </main>
  );
}
