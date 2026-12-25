import type { EvidenceBody } from '../../cases/types';
import { cases } from '../../content/uz/cases';
import styles from './artefact.module.css';
import { PhotoArt } from './PhotoArt';

const t = cases.email;

interface Props {
  body: EvidenceBody;
  /** Topshirilgandan keyin hal qiluvchi joylar ajratiladi */
  showKeys?: boolean;
}

/** Har bir dalil o‘zining asl ko‘rinishida: jurnal, xat, yozishma, hujjat, surat */
export function Artefact({ body, showKeys }: Props) {
  const hot = (x: { key?: true }) => (showKeys && x.key ? { 'data-key': true } : {});

  switch (body.kind) {
    case 'log':
      return (
        <div className={styles.log}>
          <p className={styles.logBar}>{body.source}</p>
          <ol>
            {body.lines.map((l) => (
              <li key={l.at + l.text} {...hot(l)}>
                <time>{l.at}</time> <span>{l.text}</span>
              </li>
            ))}
          </ol>
        </div>
      );
    case 'email':
      return (
        <div className={`simLight ${styles.email}`}>
          <div className={styles.emailHead}>
            <p className={styles.subject}>{body.subject}</p>
            <p>
              <b>{t.from}</b> <span>{body.from}</span>
            </p>
            <p>
              <b>{t.to}</b> <span>{body.to}</span>
            </p>
            <p>
              <b>{t.at}</b> <time>{body.at}</time>
            </p>
          </div>
          <div className={styles.emailBody}>
            {body.text.map((p) => (
              <p key={p.line} {...hot(p)}>
                {p.line}
              </p>
            ))}
          </div>
        </div>
      );
    case 'chat': {
      const people = [...new Set(body.messages.map((m) => m.who))];
      return (
        <div className={styles.chat}>
          <p className={styles.chatRoom}>{body.room}</p>
          <p className={styles.chatDay}>{body.day}</p>
          <ol>
            {body.messages.map((m) => (
              <li key={m.at + m.text} data-person={people.indexOf(m.who) % 3} {...hot(m)}>
                <b>{m.who}</b>
                <span>{m.text}</span>
                <time>{m.at}</time>
              </li>
            ))}
          </ol>
        </div>
      );
    }
    case 'note':
      return (
        <div className={`simLight ${styles.note}`}>
          <p className={styles.noteHead}>
            <span>
              <b>{body.who}</b>, {body.role}
            </span>
            <time>{body.at}</time>
          </p>
          <dl>
            {body.answers.map((a) => (
              <div key={a.q}>
                <dt>{a.q}</dt>
                <dd {...hot(a)}>{a.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      );
    case 'photo':
      return (
        <figure className={styles.photo}>
          <PhotoArt art={body.art} />
          <figcaption>
            <b>{body.caption}</b>
            <ul>
              {body.details.map((d) => (
                <li key={d.text} {...hot(d)}>
                  {d.text}
                </li>
              ))}
            </ul>
          </figcaption>
        </figure>
      );
    case 'form':
      return (
        <div className={`simLight ${styles.form}`}>
          <p className={styles.formTitle}>
            {body.title} <span>{body.number}</span>
          </p>
          <dl>
            {body.rows.map((r) => (
              <div key={r.label} {...hot(r)}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
          {body.stamp && <p className={styles.stamp}>{body.stamp}</p>}
        </div>
      );
    case 'table':
      return (
        <div className={`simLight ${styles.table}`} tabIndex={0} role="region" aria-label={body.source}>
          <table>
            <caption>{body.source}</caption>
            <thead>
              <tr>
                {body.columns.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.rows.map((r) => (
                <tr key={r.cells.join()} {...hot(r)}>
                  {r.cells.map((c, i) => (
                    <td key={i}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'chart': {
      const max = Math.max(...body.bars.map((b) => b.value));
      return (
        <div className={`simLight ${styles.chart}`}>
          <p className={styles.chartTitle}>
            {body.source}, {body.unit}
          </p>
          <ul>
            {body.bars.map((b) => (
              <li key={b.label} {...hot(b)}>
                <span className={styles.barValue}>
                  {b.value} <span className="visually-hidden">{body.unit}</span>
                </span>
                <span className={styles.bar} style={{ height: `${(b.value / max) * 8}rem` }} aria-hidden="true" />
                <span>{b.label}</span>
              </li>
            ))}
          </ul>
          <p>{body.note}</p>
        </div>
      );
    }
  }
}
