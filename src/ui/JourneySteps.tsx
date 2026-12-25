import { ui } from '../content/uz/ui';
import styles from './ui.module.css';

/** Missiya oqimining qaysi bosqichida ekanini ko‘rsatadi. `compact` — o‘yin ichidagi ixcham ko‘rinish. */
export function JourneySteps({ current, compact = false }: { current: 1 | 2 | 3 | 4; compact?: boolean }) {
  return (
    <nav className={compact ? styles.journeyCompact : styles.journey} aria-label={ui.journey.label}>
      <ol className={compact ? styles.journeyDots : styles.journeyList}>
        {ui.journey.steps.map((label, index) => {
          const step = index + 1;
          const state = step < current ? styles.journeyDone : step === current ? styles.journeyCurrent : '';
          return (
            <li
              key={label}
              className={[compact ? styles.journeyDot : styles.journeyStep, state].filter(Boolean).join(' ')}
              aria-current={step === current ? 'step' : undefined}
            >
              {!compact && (
                <span className={styles.journeyNumber} aria-hidden="true">
                  {step < current ? '✓' : step}
                </span>
              )}
              <span className={compact && step !== current ? 'visually-hidden' : styles.journeyLabel}>{label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
