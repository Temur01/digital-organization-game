import { CircleAlert, CircleCheck, CircleX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../app/store';
import { lab } from '../../content/uz/lab';
import { playGameAudio } from '../../game/audio/audioEvents';
import { isRunComplete, nextTask, runResult, startRun, submitAnswer, TASK_POINTS, type LabRun, type LabTask } from '../../lab/run';
import { clearLabRun, loadLabRun, saveLabRun } from '../../lab/session';
import { celebrate } from '../../ui/anim';
import { Button } from '../../ui/Button';
import { Stars } from '../../ui/Stars';
import type { Experiment } from './experiment';
import styles from './lab.module.css';

interface Props<T extends LabTask, A> {
  experiment: Experiment<T, A>;
  onLeave(): void;
}

export function TaskRun<T extends LabTask, A>({ experiment, onLeave }: Props<T, A>) {
  const { tasks, Stage } = experiment;
  const [run, setRun] = useState<LabRun>(() => loadLabRun(experiment.id, tasks) ?? startRun(experiment.id));
  const [answer, setAnswer] = useState<A>(() => experiment.initial(tasks[run.index]!));
  const [missed, setMissed] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const mounted = useRef(false);
  const task = tasks[run.index];

  useEffect(() => {
    if (mounted.current) heading.current?.focus();
    mounted.current = true;
  }, [run.index]);
  useEffect(() => {
    if (run.settled) nextButton.current?.focus();
  }, [run.settled]);

  if (!task) {
    const restart = () => {
      setRun(startRun(experiment.id));
      setAnswer(experiment.initial(tasks[0]!));
    };
    return <RunResult run={run} tasks={tasks} headingRef={heading} onAgain={restart} onLeave={onLeave} />;
  }

  const check = () => {
    const points = experiment.grade(task, answer);
    const after = submitAnswer(run, tasks, points);
    if (after === run) return;
    playGameAudio({ type: 'quizAnswer', correct: points === TASK_POINTS });
    setRun(after);
    setMissed(after.settled ? null : [experiment.outcome?.(task, answer, false), task.hint].filter(Boolean).join(' '));
    if (isRunComplete(after, tasks)) {
      clearLabRun(experiment.id);
      const result = runResult(after, tasks, new Date().toISOString());
      useGameStore.getState().finishActivity(result);
    } else saveLabRun(after, tasks);
  };

  const next = () => {
    const after = nextTask(run);
    const following = tasks[after.index];
    if (following) setAnswer(experiment.initial(following));
    else if (runResult(after, tasks, '').stars === 3) celebrate('big');
    setRun(after);
  };

  const earned = run.settled ? run.points[run.index]! : 0;
  const verdict = earned === TASK_POINTS ? lab.right : earned === 0 ? lab.wrong : run.tries > 1 ? lab.rightLate : lab.partial;
  const tone = earned === TASK_POINTS ? 'right' : earned === 0 ? 'wrong' : 'partial';
  const Icon = earned === TASK_POINTS ? CircleCheck : earned === 0 ? CircleX : CircleAlert;

  return (
    <section className={styles.run}>
      <div className={styles.progress}>
        <span>{lab.progress(run.index + 1, tasks.length)}</span>
        <span className={styles.ticks} aria-hidden="true">
          {tasks.map((t, i) => (
            <i key={t.id} data-points={run.points[i]} data-current={i === run.index || undefined} />
          ))}
        </span>
      </div>
      <h2 ref={heading} tabIndex={-1} className={styles.prompt}>
        {task.prompt}
      </h2>
      <Stage
        key={task.id}
        task={task}
        answer={answer}
        settled={run.settled}
        onChange={(a) => {
          setAnswer(a);
          setMissed(null);
        }}
      />
      <div className={styles.foot}>
        <div role="status" className={styles.feedback}>
          {run.settled && (
            <div className={styles.verdict} data-tone={tone}>
              <Icon size="1.5rem" aria-hidden="true" />
              <div>
                <strong>
                  {verdict} <span className={styles.points}>{lab.points(earned)}</span>
                </strong>
                <p>
                  {experiment.outcome?.(task, answer, true)} {task.lesson}
                </p>
              </div>
            </div>
          )}
          {!run.settled && missed && (
            <div className={styles.verdict} data-tone="partial">
              <CircleAlert size="1.5rem" aria-hidden="true" />
              <div>
                <strong>{lab.retry}</strong>
                <p>{missed}</p>
              </div>
            </div>
          )}
        </div>
        {run.settled ? (
          <Button key="next" ref={nextButton} onClick={next}>
            {run.index + 1 === tasks.length ? lab.finish : lab.next}
          </Button>
        ) : (
          <Button key="check" onClick={check} disabled={!experiment.ready(task, answer)}>
            {lab.check}
          </Button>
        )}
      </div>
    </section>
  );
}

interface ResultProps {
  run: LabRun;
  tasks: readonly LabTask[];
  headingRef: React.RefObject<HTMLHeadingElement>;
  onAgain(): void;
  onLeave(): void;
}

function RunResult({ run, tasks, headingRef, onAgain, onLeave }: ResultProps) {
  const { score, maxScore, stars } = runResult(run, tasks, '');
  return (
    <section className={styles.run}>
      <div className={styles.resultHead}>
        <div>
          <h2 ref={headingRef} tabIndex={-1} className={styles.prompt}>
            {lab.resultTitle}
          </h2>
          <p>{lab.resultLead[stars]}</p>
        </div>
        <div className={styles.resultScore}>
          <Stars value={stars} size="lg" pop />
          <strong>{lab.score(score, maxScore)}</strong>
        </div>
      </div>
      <ol className={styles.recap}>
        {tasks.map((t, i) => {
          const p = run.points[i]!;
          const Icon = p === TASK_POINTS ? CircleCheck : p === 0 ? CircleX : CircleAlert;
          return (
            <li key={t.id} data-tone={p === TASK_POINTS ? 'right' : p === 0 ? 'wrong' : 'partial'}>
              <Icon size="1.3rem" aria-hidden="true" />
              <p>{t.lesson}</p>
              <span className={styles.points}>{lab.points(p)}</span>
            </li>
          );
        })}
      </ol>
      <div className={styles.actions}>
        <Button onClick={onAgain}>{lab.again}</Button>
        <Button variant="secondary" onClick={onLeave}>
          {lab.other}
        </Button>
      </div>
    </section>
  );
}
