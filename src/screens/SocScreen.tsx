import { useRef, useState } from 'react';
import { playGameAudio } from '../game/audio/audioEvents';
import { useGameStore } from '../app/store';
import { SHIFTS } from '../content/soc';
import { createShift, isComplete, summarize } from '../soc/engine';
import { loadSocSession, saveSocSession } from '../soc/session';
import type { ShiftId, SocState } from '../soc/types';
import { celebrate } from '../ui/anim';
import { ShiftDesk } from './soc/ShiftDesk';
import { ShiftIntro } from './soc/ShiftIntro';
import { ShiftReport } from './soc/ShiftReport';

type Mode = 'intro' | 'desk' | 'report';

export function SocScreen() {
  const finishActivity = useGameStore((s) => s.finishActivity);
  const [run, setRun] = useState<SocState | null>(() => loadSocSession(SHIFTS));
  const [mode, setMode] = useState<Mode>(run ? 'desk' : 'intro');
  const submitted = useRef(false);

  const update = (next: SocState) => {
    saveSocSession(next);
    setRun(next);
  };

  const start = (id: ShiftId) => {
    submitted.current = false;
    update(createShift(SHIFTS[id]));
    setMode('desk');
  };

  const handOver = () => {
    if (!run || submitted.current || !isComplete(SHIFTS[run.shift], run)) return;
    submitted.current = true;
    const { score, maxScore, stars, answers } = summarize(SHIFTS[run.shift], run);
    saveSocSession(null);
    finishActivity({ kind: 'soc', id: run.shift, score, maxScore, stars, answers, finishedAt: new Date().toISOString() });
    if (stars === 3) celebrate('big');
    playGameAudio({ type: 'quizAnswer', correct: stars > 0 });
    setMode('report');
  };

  const closeReport = () => {
    setRun(null);
    setMode('intro');
  };

  if (run && mode === 'desk')
    return <ShiftDesk shift={SHIFTS[run.shift]} state={run} onChange={update} onLeave={() => setMode('intro')} onHandOver={handOver} />;
  if (run && mode === 'report') return <ShiftReport shift={SHIFTS[run.shift]} state={run} onStart={start} onClose={closeReport} />;
  return <ShiftIntro run={run} onStart={start} onResume={() => setMode('desk')} />;
}
