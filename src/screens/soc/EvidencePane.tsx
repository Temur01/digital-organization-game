import { ChartColumn, ChevronDown, FileText, IdCard, KeyRound, Mail, MessageSquare, ScrollText } from 'lucide-react';
import { forwardRef, useState } from 'react';
import { soc as t } from '../../content/uz/soc';
import type { EvidenceView, SocAlert } from '../../soc/types';
import { Button } from '../../ui/Button';
import styles from '../soc.module.css';
import { SeverityTag } from './AlertQueue';
import { EvidenceBody } from './EvidenceBody';

const TYPE_ICON = { log: ScrollText, mail: Mail, access: IdCard, chat: MessageSquare, record: FileText, volume: ChartColumn } satisfies Record<
  EvidenceView['type'],
  unknown
>;

interface Props {
  alert: SocAlert;
  opened: string[];
  decided: boolean;
  left: number;
  onInspect(id: string): void;
  onDecide(): void;
}

export const EvidencePane = forwardRef<HTMLHeadingElement, Props>(function EvidencePane({ alert, opened, decided, left, onInspect, onDecide }, ref) {
  const [folded, setFolded] = useState<string[]>([]);
  // Qarordan keyin qolgan dalillarni o‘rganish bepul va ballga ta’sir qilmaydi
  const [extra, setExtra] = useState<string[]>([]);
  const closed = alert.evidence.filter((e) => !opened.includes(e.id));
  const stuck = !decided && closed.length > 0 && closed.every((e) => e.cost > left);

  const toggle = (id: string) => {
    if (opened.includes(id) || extra.includes(id)) setFolded((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
    else if (decided) setExtra((x) => [...x, id]);
    else onInspect(id);
  };

  return (
    <section className={[styles.pane, styles.evidence].join(' ')} aria-labelledby="soc-alert">
      <div className={styles.alertHead}>
        <h2 id="soc-alert" ref={ref} tabIndex={-1}>
          {alert.title}
        </h2>
        <p>
          <SeverityTag value={alert.severity} />
          <span>{alert.source}</span>
          <time>{alert.time}</time>
        </p>
      </div>
      <p className={stuck ? styles.stuck : styles.hint}>{decided ? t.evidenceAfter : stuck ? (left === 0 ? t.outOfTime : t.nothingFits) : t.evidenceHint}</p>
      <ul className={styles.items}>
        {alert.evidence.map((e) => {
          const seen = opened.includes(e.id) || extra.includes(e.id);
          const shown = seen && !folded.includes(e.id);
          const blocked = !seen && !decided && e.cost > left;
          const Icon = TYPE_ICON[e.view.type];
          return (
            <li key={e.id} className={seen ? styles.itemSeen : ''}>
              <h3>
                <button type="button" aria-expanded={shown} aria-disabled={blocked || undefined} onClick={() => toggle(e.id)}>
                  <Icon size="1.25rem" aria-hidden="true" />
                  <span className={styles.itemLabel}>
                    {e.label} <small>{t.evidenceTypes[e.view.type]}</small>
                  </span>
                  {decided && e.finding && (
                    <span className={styles.decisive}>
                      <KeyRound size="1em" aria-hidden="true" /> {t.decisive}
                    </span>
                  )}
                  {seen ? (
                    <ChevronDown className={styles.chevron} size="1.1em" aria-hidden="true" />
                  ) : (
                    <span className={styles.price}>
                      {!decided && <span>{t.minutes(e.cost)}</span>}
                      <strong>{blocked ? t.tooLong : decided ? t.show : t.inspect}</strong>
                    </span>
                  )}
                </button>
              </h3>
              {shown && (
                <div className={styles.itemBody}>
                  <EvidenceBody view={e.view} reveal={decided} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className={styles.toDecision}>
        <Button onClick={onDecide}>{t.toDecision}</Button>
      </div>
    </section>
  );
});
