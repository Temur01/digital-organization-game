import { DoorOpen, UserRound } from 'lucide-react';
import { soc as t } from '../../content/uz/soc';
import type { EvidenceView } from '../../soc/types';
import styles from '../soc.module.css';

const number = (n: number) =>
  String(n)
    .replace('.', ',')
    .replace(/\B(?=(\d{3})+(?!\d)(?!,))/g, '\u00a0');

/** Har bir dalil o‘z ko‘rinishida: jurnal — jadval, xat — qog‘oz, karta — karta */
export function EvidenceBody({ view, reveal }: { view: EvidenceView; reveal: boolean }) {
  const isKey = (i: number) => reveal && !!view.mark?.includes(i);
  const row = (i: number, base = '') => [base, isKey(i) ? styles.key : ''].filter(Boolean).join(' ') || undefined;
  const keyNote = (i: number) => isKey(i) && <span className="visually-hidden"> ({t.decisive})</span>;

  switch (view.type) {
    case 'log':
      return (
        <div className={styles.log} tabIndex={0} role="region" aria-label={t.scrollable}>
          <table>
            <thead>
              <tr>
                {view.columns.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {view.rows.map((cells, i) => (
                <tr key={i} className={row(i)}>
                  {cells.map((cell, j) => (
                    <td key={j}>
                      {cell}
                      {j === cells.length - 1 && keyNote(i)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'mail':
      return (
        <div className={['simLight', styles.mail].join(' ')}>
          <dl>
            {view.headers.map(([k, v], i) => (
              <div key={k} className={row(i)}>
                <dt>{k}</dt>
                <dd>
                  {v}
                  {keyNote(i)}
                </dd>
              </div>
            ))}
          </dl>
          {view.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      );
    case 'access':
      return (
        <div className={styles.access}>
          <div className={styles.badge}>
            <UserRound size="2.4rem" strokeWidth={1.4} aria-hidden="true" />
            <dl>
              <dt>{t.cardHolder}</dt>
              <dd>{view.holder}</dd>
              <dt>{t.cardNumber}</dt>
              <dd className={styles.mono}>{view.card}</dd>
            </dl>
          </div>
          <ol>
            {view.entries.map(([time, door, result], i) => (
              <li key={time} className={row(i)}>
                <time>{time}</time>
                <DoorOpen size="1.1em" aria-hidden="true" />
                <span>
                  {door} <em>{result}</em>
                  {keyNote(i)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      );
    case 'chat':
      return (
        <div className={styles.chat}>
          <p>
            <strong>{view.person}</strong> <span>{view.role}</span>
          </p>
          <ul>
            {view.lines.map((l, i) => (
              <li key={i} className={row(i, l.me ? styles.mine : '')}>
                <span className="visually-hidden">{l.me ? t.me : view.person}: </span>
                {l.text}
                {keyNote(i)}
                <time>{l.time}</time>
              </li>
            ))}
          </ul>
        </div>
      );
    case 'record':
      return (
        <div className={['simLight', styles.record].join(' ')}>
          <p>{view.form}</p>
          <dl>
            {view.fields.map(([k, v], i) => (
              <div key={k} className={row(i)}>
                <dt>{k}</dt>
                <dd>
                  {v}
                  {keyNote(i)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      );
    case 'volume': {
      const max = Math.max(...view.bars.map(([, v]) => v));
      return (
        <figure className={styles.volume}>
          <figcaption>{view.unit ? `${view.caption}, ${view.unit}` : view.caption}</figcaption>
          <ul>
            {view.bars.map(([label, value]) => (
              <li key={label}>
                <span>{label}</span>
                <span className={styles.volumeTrack} aria-hidden="true">
                  <span style={{ width: `${Math.max(1, (value / max) * 100)}%` }} />
                </span>
                <span>{number(value)}</span>
              </li>
            ))}
          </ul>
        </figure>
      );
    }
  }
}
