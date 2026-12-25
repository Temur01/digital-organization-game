import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useScreenHeading } from '../../app/hooks';
import { useGameStore } from '../../app/store';
import { training } from '../../content/uz/training';
import styles from './ops.module.css';

interface Props {
  title: string;
  lead?: string;
  /** Sarlavha o‘ng tomoni: hisob, vaqt, holat */
  aside?: ReactNode;
  /** Standart: mashq markaziga qaytadi */
  onBack?(): void;
  backLabel?: string;
  /** Ish stoli: keng ekranni to‘liq egallaydi */
  wide?: boolean;
  children: ReactNode;
}

/** Mashq markazidagi sahifalar uchun umumiy qobiq */
export function TrainingPage({ title, lead, aside, onBack, backLabel = training.back, wide, children }: Props) {
  const goTo = useGameStore((s) => s.goTo);
  const heading = useScreenHeading<HTMLHeadingElement>();
  return (
    <main className={[styles.page, wide ? styles.wide : ''].join(' ')}>
      <header className={styles.head}>
        <button type="button" className={styles.back} onClick={onBack ?? (() => goTo('hub'))}>
          <ArrowLeft size="1.1em" aria-hidden="true" /> {backLabel}
        </button>
        <div className={styles.headRow}>
          <div>
            <h1 ref={heading} tabIndex={-1} className={styles.title}>
              {title}
            </h1>
            {lead && <p className={styles.lead}>{lead}</p>}
          </div>
          {aside && <div className={styles.aside}>{aside}</div>}
        </div>
      </header>
      {children}
    </main>
  );
}
