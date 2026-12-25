import { Eye, Minus, Pencil } from 'lucide-react';
import type { CSSProperties } from 'react';
import { DICTIONARY } from '../../content/lab/parol';
import { applyEdits, SENTENCE } from '../../content/lab/shifr';
import { axisPosition, crackSeconds, estimatePassword } from '../../lab/password';
import { sha256 } from '../../lab/sha256';
import type { LabId } from '../../lab/run';
import { Dissected } from './Manzil';
import { BitGrid } from './Shifr';
import styles from './preview.module.css';

const BASE = sha256(SENTENCE);
const EDITED = sha256(applyEdits(SENTENCE, ['amount']));
const PASSWORDS = ['Malika1994', 'kema-soat-tarvuz-lampa-sandiq'] as const;
const OPEN = [2, 2, 1, 1, 2, 2, 2, 1, 2];
const LEAST = [2, 0, 0, 0, 2, 1, 0, 0, 2];
const ICONS = [Minus, Eye, Pencil];

/** Menyudagi jonli namuna: ko‘rsatkich ustiga kelganda asbob ishlab ko‘rsatadi */
export function Preview({ id, active }: { id: LabId; active: boolean }) {
  if (id === 'parol') {
    const { parts, log } = estimatePassword(PASSWORDS[active ? 1 : 0], DICTIONARY, ['malika', '1994']);
    return (
      <div className={styles.parol}>
        <div className={styles.pins}>
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} style={{ '--h': Math.min(1, (parts[i]?.log ?? 0) / 5) } as CSSProperties} />
          ))}
        </div>
        <code>{PASSWORDS[active ? 1 : 0]}</code>
        <div className={styles.rail}>
          <i style={{ '--p': Math.max(0.02, axisPosition(crackSeconds(log, 'offline'))) } as CSSProperties} />
        </div>
      </div>
    );
  }
  if (id === 'manzil')
    return (
      <div className={styles.manzil} data-active={active || undefined}>
        <Dissected url="https://kompaniya.example.tekshiruv.example/kirish" preview />
      </div>
    );
  if (id === 'shifr')
    return (
      <div className={styles.shifr}>
        <code>{active ? '7 500 000 so‘m' : '1 500 000 so‘m'}</code>
        <BitGrid hash={active ? EDITED : BASE} base={BASE} />
      </div>
    );
  return (
    <div className={styles.ruxsat}>
      {(active ? LEAST : OPEN).map((level, i) => {
        const Icon = ICONS[level]!;
        return (
          <span key={i} data-level={level}>
            <Icon size="1.2rem" />
          </span>
        );
      })}
    </div>
  );
}
