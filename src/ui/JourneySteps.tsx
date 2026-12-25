import { ui } from '../content/uz/ui';
import styles from './ui.module.css';

type Step = 1 | 2 | 3 | 4;

interface JourneyStepsProps {
  current: Step;
  /** O‘yin ichidagi ixcham ko‘rinish */
  compact?: boolean;
  /** O‘tilgan bosqichga qaytish. Berilmagan bosqich — oddiy matn. */
  onStep?: Partial<Record<Step, () => void>>;
}

/** Missiya oqimining qaysi bosqichida ekanini ko‘rsatadi */
export function JourneySteps({ current, compact = false, onStep }: JourneyStepsProps) {
  const steps = ui.journey.steps;

  if (compact) {
    return (
      <div className={styles.journeyCompact} role="img" aria-label={`${ui.journey.label}: ${ui.journey.position(current, steps.length)}, ${steps[current - 1]}`}>
        <span className={styles.journeySegments}>
          {steps.map((label, i) => (
            <span key={label} className={i + 1 < current ? styles.stepBarDone : i + 1 === current ? styles.stepBarCurrent : styles.stepBar} />
          ))}
        </span>
        <span className={styles.journeyCompactLabel}>{steps[current - 1]}</span>
      </div>
    );
  }

  return (
    <nav className={styles.journey} aria-label={ui.journey.label}>
      <ol className={styles.journeyList}>
        {steps.map((label, i) => {
          const step = (i + 1) as Step;
          const done = step < current;
          const go = done ? onStep?.[step] : undefined;
          const content = (
            <>
              <span className={styles.journeyNumber} aria-hidden="true">
                {done ? '✓' : step}
              </span>
              <span className={styles.journeyLabel}>{label}</span>
              {done && <span className="visually-hidden"> ({ui.journey.done})</span>}
            </>
          );
          return (
            <li
              key={label}
              className={[styles.journeyStep, done ? styles.journeyDone : step === current ? styles.journeyCurrent : ''].filter(Boolean).join(' ')}
              aria-current={step === current ? 'step' : undefined}
            >
              {go ? (
                <button type="button" className={styles.journeyItem} onClick={go}>
                  {content}
                </button>
              ) : (
                <span className={styles.journeyItem}>{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
