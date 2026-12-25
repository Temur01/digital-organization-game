import { useState } from 'react';
import { useGameStore } from '../app/store';
import { LAB_TASKS } from '../content/lab';
import { lab } from '../content/uz/lab';
import { training } from '../content/uz/training';
import { LAB_IDS, type LabId, type LabTask } from '../lab/run';
import { loadLabRun } from '../lab/session';
import { activityKey } from '../progress/activities';
import { Button } from '../ui/Button';
import { TrainingPage } from '../ui/ops/TrainingPage';
import { Stars } from '../ui/Stars';
import type { Experiment } from './lab/experiment';
import { manzil } from './lab/Manzil';
import { parol } from './lab/Parol';
import { Preview } from './lab/Preview';
import { ruxsat } from './lab/Ruxsat';
import { shifr } from './lab/Shifr';
import { TaskRun } from './lab/TaskRun';
import styles from './lab/lab.module.css';

type Mode = 'free' | 'tasks';

export function LabScreen() {
  const [open, setOpen] = useState<LabId | null>(null);
  const close = () => setOpen(null);
  switch (open) {
    case 'parol':
      return <Bench key={open} experiment={parol} onBack={close} />;
    case 'manzil':
      return <Bench key={open} experiment={manzil} onBack={close} />;
    case 'shifr':
      return <Bench key={open} experiment={shifr} onBack={close} />;
    case 'ruxsat':
      return <Bench key={open} experiment={ruxsat} onBack={close} />;
    default:
      return <Menu key="menu" onOpen={setOpen} />;
  }
}

function Menu({ onOpen }: { onOpen(id: LabId): void }) {
  const bests = useGameStore((s) => s.progress.activities);
  const [active, setActive] = useState<LabId | null>(null);
  return (
    <TrainingPage title={lab.title} lead={lab.lead}>
      <ul className={styles.menu}>
        {LAB_IDS.map((id) => {
          const best = bests?.[activityKey('lab', id)];
          const run = loadLabRun(id, LAB_TASKS[id]);
          const on = () => setActive(id);
          const off = () => setActive(null);
          return (
            <li key={id} onPointerEnter={on} onPointerLeave={off} onFocus={on} onBlur={off}>
              <div className={styles.preview} aria-hidden="true">
                <Preview id={id} active={active === id} />
              </div>
              <div className={styles.menuText}>
                <h2>
                  <button type="button" className={styles.open} onClick={() => onOpen(id)}>
                    {lab.labs[id].title}
                  </button>
                </h2>
                <p>{lab.labs[id].lead}</p>
                <div className={styles.menuState}>
                  <span>{run ? lab.resume(run.index + 1) : best ? training.best(best.score, best.maxScore) : lab.taskCount(LAB_TASKS[id].length)}</span>
                  {best && <Stars value={best.stars} size="sm" />}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </TrainingPage>
  );
}

function Bench<T extends LabTask, A>({ experiment, onBack }: { experiment: Experiment<T, A>; onBack(): void }) {
  const [mode, setMode] = useState<Mode>(() => (loadLabRun(experiment.id, experiment.tasks) ? 'tasks' : 'free'));
  const { title, lead } = lab.labs[experiment.id];
  const { Free } = experiment;
  const modes = (
    <div role="group" aria-label={lab.modes.label} className={styles.modes}>
      {(['free', 'tasks'] as const).map((m) => (
        <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
          {lab.modes[m]}
        </button>
      ))}
    </div>
  );
  return (
    <TrainingPage title={title} lead={mode === 'free' ? lead : undefined} onBack={onBack} backLabel={lab.back} aside={modes}>
      {mode === 'free' ? (
        <div className={styles.free}>
          <Free />
          <Button onClick={() => setMode('tasks')}>{lab.toTasks}</Button>
        </div>
      ) : (
        <TaskRun experiment={experiment} onLeave={onBack} />
      )}
    </TrainingPage>
  );
}
