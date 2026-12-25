import { useEffect, useRef } from 'react';
import type { CaseState } from '../../cases/engine';
import type { CaseDef } from '../../cases/types';
import { cases as t } from '../../content/uz/cases';
import { TrainingPage } from '../../ui/ops/TrainingPage';
import styles from '../cases.module.css';
import { ChainAxis } from './ChainAxis';
import { ChainStage } from './ChainStage';
import { ConclusionStage } from './ConclusionStage';
import { Debrief } from './Debrief';
import { EvidenceStage } from './EvidenceStage';

export interface StageProps {
  def: CaseDef;
  state: CaseState;
  onChange(next: CaseState): void;
}

interface Props extends StageProps {
  onClose(): void;
  onRestart(): void;
  onLeave(): void;
}

export function CasePlay({ def, state, onChange, onClose, onRestart, onLeave }: Props) {
  const { phase } = state;
  const board = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  // Bosqich almashganda fokus yangi savolga o‘tadi
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const heading = board.current?.querySelector<HTMLElement>('[data-stage-heading]');
    heading?.focus({ preventScroll: true });
    board.current?.scrollIntoView?.({ block: 'start' });
  }, [phase]);

  const current = t.stageOf[phase];
  const props = { def, state, onChange };
  return (
    <TrainingPage
      wide
      title={def.title}
      onBack={onLeave}
      backLabel={t.back}
      aside={
        <ol className={styles.stages} aria-label={t.stagesLabel}>
          {Object.values(t.stages).map((name, i) => (
            <li key={name} aria-current={i === current ? 'step' : undefined} data-done={i < current || undefined}>
              {name}
            </li>
          ))}
        </ol>
      }
    >
      <div ref={board} className={styles.board}>
        {phase !== 'debrief' && <ChainAxis def={def} state={state} />}
        {(phase === 'evidence' || phase === 'review') && <EvidenceStage {...props} />}
        {phase === 'chain' && <ChainStage {...props} />}
        {(phase === 'root' || phase === 'measures') && <ConclusionStage {...props} onClose={onClose} />}
        {phase === 'debrief' && <Debrief def={def} state={state} onRestart={onRestart} onLeave={onLeave} />}
      </div>
    </TrainingPage>
  );
}
