import { useSyncExternalStore } from 'react';
import type { CaseDef } from '../../cases/types';
import { cases as t } from '../../content/uz/cases';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';
import styles from '../cases.module.css';
import { Artefact } from './Artefact';
import { KIND_ICON } from './icons';

const WIDE = '(min-width: 62rem)';
const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia?.(WIDE);
  mq?.addEventListener('change', cb);
  return () => mq?.removeEventListener('change', cb);
};
const useWide = () => useSyncExternalStore(subscribeWide, () => !!window.matchMedia?.(WIDE).matches);

interface ReferenceProps {
  def: CaseDef;
  marked: string[];
  selected: string | null;
  onSelect(id: string | null): void;
}

/** Keng ekranda dalil savol yonida, tor ekranda ustida ochiladi */
export function Reference({ def, marked, selected, onSelect }: ReferenceProps) {
  const wide = useWide();
  const relevant = def.evidence.filter((e) => e.relevant);
  const shown = def.evidence.find((e) => e.id === selected) ?? (wide ? (relevant.find((e) => marked.includes(e.id)) ?? relevant[0]!) : null);
  const number = shown ? def.evidence.indexOf(shown) + 1 : 0;
  return (
    <div className={styles.reference}>
      <h3 className={styles.referenceTitle}>{t.chain.reference}</h3>
      <ul className={styles.referenceList}>
        {relevant.map((e) => {
          const Icon = KIND_ICON[e.body.kind];
          const n = def.evidence.indexOf(e) + 1;
          return (
            <li key={e.id}>
              <button
                type="button"
                aria-label={t.evidence.item(n, e.title)}
                aria-current={wide && shown?.id === e.id ? 'true' : undefined}
                onClick={() => onSelect(e.id)}
              >
                <Icon aria-hidden="true" /> <span className={styles.indexNumber}>{n}</span>
                <span className={styles.referenceName}>{e.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {shown &&
        (wide ? (
          <div className={styles.referenceDesk}>
            <Artefact key={shown.id} body={shown.body} showKeys />
          </div>
        ) : (
          <Modal title={t.evidence.item(number, shown.title)} onEscape={() => onSelect(null)}>
            <Artefact body={shown.body} showKeys />
            <div className={styles.modalFoot}>
              <Button variant="secondary" autoFocusTarget onClick={() => onSelect(null)}>
                {t.chain.close}
              </Button>
            </div>
          </Modal>
        ))}
    </div>
  );
}
