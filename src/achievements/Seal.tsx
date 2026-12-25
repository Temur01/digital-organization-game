import { Check } from 'lucide-react';
import { squaresPath, starPath, strapPath } from './girih';
import styles from './achievements.module.css';

interface Props {
  tier: 1 | 2 | 3;
  earned: boolean;
  /** 0–1: yulduz chizig‘i shu ulushgacha chiziladi */
  share: number;
}

/** Girih muhr: olinmagan — chiziq, olingan — to‘ldirilgan. Ma’nosi yonidagi matnda beriladi. */
export function Seal({ tier, earned, share }: Props) {
  return (
    <span className={[styles.seal, earned ? styles.sealEarned : ''].join(' ')} aria-hidden="true">
      <svg viewBox="0 0 100 100" focusable="false">
        <path className={styles.sealBody} d={starPath(50, 50, 47)} />
        {!earned && share > 0 && <path className={styles.sealProgress} d={starPath(50, 50, 47)} pathLength={100} strokeDasharray={`${share * 100} 100`} />}
        <path className={styles.sealLine} d={squaresPath(50, 50, tier === 1 ? 33 : 38)} />
        {tier > 1 && <path className={styles.sealLine} d={strapPath(50, 50, 38)} />}
        {tier > 2 && <circle className={styles.sealLine} cx="50" cy="50" r="41" />}
        {earned && <circle className={styles.sealCore} cx="50" cy="50" r="16" />}
      </svg>
      {earned && <Check className={styles.sealCheck} strokeWidth={3} />}
    </span>
  );
}
