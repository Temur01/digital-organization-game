import { ui } from '../content/uz/ui';
import { Button } from './Button';
import { Modal } from './Modal';
import styles from './ui.module.css';

/** Birinchi o‘yin uchun qisqa qo‘llanma. Istalgan payt yopiladi, sozlamalardan qayta ochiladi. */
export function PlayGuide({ onClose }: { onClose(): void }) {
  return (
    <Modal title={ui.guide.heading} onEscape={onClose} size="md">
      <ol className={styles.guideList}>
        {ui.guide.steps.map((s) => (
          <li key={s.title} className={styles.guideStep}>
            <span className={styles.guideIcon} aria-hidden="true">
              {s.icon}
            </span>
            <span>
              <strong>{s.title}</strong>
              <span className={styles.guideText}>{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className={styles.muted}>{ui.guide.again}</p>
      <div className={styles.actions}>
        <Button onClick={onClose} autoFocusTarget>
          {ui.guide.start}
        </Button>
      </div>
    </Modal>
  );
}
