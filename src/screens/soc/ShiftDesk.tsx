import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useScreenHeading } from '../../app/hooks';
import { soc as t } from '../../content/uz/soc';
import { playGameAudio } from '../../game/audio/audioEvents';
import { decide, nextOpen, openEvidence, outcomeOf, selectAlert, summarize, timeLeft } from '../../soc/engine';
import type { Call, Shift, SocState } from '../../soc/types';
import styles from '../soc.module.css';
import { AlertQueue } from './AlertQueue';
import { DecisionPane } from './DecisionPane';
import { EvidencePane } from './EvidencePane';

const STEPS = ['queue', 'evidence', 'decision'] as const;
type Step = (typeof STEPS)[number];

interface Props {
  shift: Shift;
  state: SocState;
  onChange(next: SocState): void;
  onLeave(): void;
  onHandOver(): void;
}

export function ShiftDesk({ shift, state, onChange, onLeave, onHandOver }: Props) {
  const heading = useScreenHeading<HTMLHeadingElement>();
  const alertHeading = useRef<HTMLHeadingElement>(null);
  const decisionHeading = useRef<HTMLHeadingElement>(null);
  // Tor ekranda bir vaqtda bitta bosqich ko‘rinadi; keng ekranda uchalasi yonma-yon
  const [step, setStep] = useState<Step>('queue');
  const [focusOn, setFocusOn] = useState<{ step: Step } | null>(null);
  const [said, setSaid] = useState('');

  useEffect(() => {
    if (focusOn?.step === 'evidence') alertHeading.current?.focus();
    if (focusOn?.step === 'decision') decisionHeading.current?.focus();
  }, [focusOn]);

  const alert = shift.alerts.find((a) => a.id === state.selected)!;
  const call = state.calls[alert.id];
  const left = timeLeft(shift, state);
  const summary = summarize(shift, state);
  const next = nextOpen(shift, state);

  const goStep = (to: Step) => {
    setStep(to);
    setFocusOn({ step: to });
  };
  const openAlert = (id: string) => {
    onChange(selectAlert(shift, state, id));
    goStep('evidence');
  };
  const inspect = (evidenceId: string) => {
    const after = openEvidence(shift, state, alert.id, evidenceId);
    if (after === state) return;
    onChange(after);
    setSaid(t.opened(alert.evidence.find((e) => e.id === evidenceId)!.label, timeLeft(shift, after)));
  };
  const confirm = (choice: Call) => {
    const after = decide(shift, state, alert.id, choice);
    if (after === state) return;
    onChange(after);
    playGameAudio({ type: 'quizAnswer', correct: outcomeOf(alert, choice).ok });
    goStep('decision');
  };

  return (
    <main className={styles.desk} data-step={step}>
      <header className={styles.bar}>
        <button type="button" className={styles.leave} onClick={onLeave}>
          <ArrowLeft size="1.1em" aria-hidden="true" /> {t.backToShifts}
        </button>
        <h1 ref={heading} tabIndex={-1}>
          {t.shifts[shift.id].name}
        </h1>
        <dl className={styles.gauges}>
          <Gauge label={t.timeLeft} text={t.minutes(left)} share={left / shift.budget} tone="time" />
          <Gauge label={t.defense} text={String(summary.defense)} share={summary.defense / 100} />
          <Gauge label={t.trust} text={String(summary.trust)} share={summary.trust / 100} />
        </dl>
      </header>
      <nav className={styles.steps} aria-label={t.stepsLabel}>
        {STEPS.map((s) => (
          <button key={s} type="button" aria-current={step === s ? 'step' : undefined} onClick={() => goStep(s)}>
            {t.steps[s]}
          </button>
        ))}
      </nav>
      <div className={styles.panes}>
        <AlertQueue shift={shift} state={state} onMove={(id) => onChange(selectAlert(shift, state, id))} onOpen={openAlert} />
        <EvidencePane
          key={`e-${alert.id}`}
          ref={alertHeading}
          alert={alert}
          opened={state.opened[alert.id] ?? []}
          decided={!!call}
          left={left}
          onInspect={inspect}
          onDecide={() => goStep('decision')}
        />
        <DecisionPane
          key={`d-${alert.id}`}
          ref={decisionHeading}
          alert={alert}
          call={call}
          opened={state.opened[alert.id] ?? []}
          onConfirm={confirm}
          onNext={next ? () => openAlert(next) : null}
          onHandOver={onHandOver}
        />
      </div>
      <p className="visually-hidden" role="status">
        {said}
      </p>
    </main>
  );
}

function Gauge({ label, text, share, tone }: { label: string; text: string; share: number; tone?: 'time' }) {
  const low = share < (tone === 'time' ? 0.2 : 0.6);
  return (
    <div className={[styles.gauge, tone === 'time' ? styles.gaugeTime : '', low ? styles.gaugeLow : ''].join(' ')}>
      <dt>{label}</dt>
      <dd>{text}</dd>
      <span className={styles.gaugeTrack} aria-hidden="true">
        <span style={{ transform: `scaleX(${share})` }} />
      </span>
    </div>
  );
}
