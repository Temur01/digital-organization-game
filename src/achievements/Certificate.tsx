import { companyConfig } from '../app/config';
import { certificate as t } from '../content/uz/achievements';
import { formatFullDay } from '../content/uz/daily';
import { FIELD_LABELS } from '../content/uz/training';
import { type CertificateStatus } from './engine';
import { percent } from '../progress/mastery';
import { girihBorder, starPath, strapPath } from './girih';
import styles from './certificate.module.css';

const BORDER = girihBorder(8.5, 9, 280, 192, 8);

interface Props {
  name: string;
  day: string;
  status: CertificateStatus;
}

/** A4 yotiq varaq (297 × 210). Barcha o‘lchamlar varaq kengligiga nisbatan: ekranda ham, qog‘ozda ham bir xil. */
export function Certificate({ name, day, status }: Props) {
  return (
    <article className={styles.sheet}>
      <div className={styles.paper}>
        <svg className={styles.border} viewBox="0 0 297 210" aria-hidden="true" focusable="false">
          <path className={styles.star} d={BORDER.stars} />
          <path className={styles.fine} d={BORDER.straps + BORDER.links} />
          {BORDER.rails.map((r) => (
            <rect key={r.x} className={styles.rail} x={r.x} y={r.y} width={r.w} height={r.h} />
          ))}
        </svg>
        <div className={styles.content}>
          <p className={styles.issuer}>{companyConfig.gameTitle}</p>
          <h3 className={styles.title}>{t.paperTitle}</h3>
          <p className={styles.name}>{name}</p>
          <p className={styles.body}>{t.body(status.missionsTotal)}</p>

          <div className={styles.results}>
            <div className={styles.level}>
              <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                <path className={styles.levelStar} d={starPath(50, 50, 48)} />
                <path className={styles.levelLine} d={strapPath(50, 50, 40)} />
                <circle className={styles.levelCore} cx="50" cy="50" r="22" />
              </svg>
              <strong>{percent(status.shield)}%</strong>
              <span>{t.level}</span>
            </div>
            <div>
              <p className={styles.fieldsTitle}>{t.fields}</p>
              <dl className={styles.fields}>
                {status.fields.map(({ field, level }) => (
                  <div key={field}>
                    <dt>{FIELD_LABELS[field].name}</dt>
                    <dd>
                      <span className={styles.bar} aria-hidden="true">
                        <span style={{ width: `${percent(level)}%` }} />
                      </span>
                      {percent(level)}%
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <dl className={styles.facts}>
            <div>
              <dt>{t.org}</dt>
              <dd>{companyConfig.name}</dd>
            </div>
            <div>
              <dt>{t.stars}</dt>
              <dd>{t.starsValue(status.stars, status.maxStars)}</dd>
            </div>
            <div>
              <dt>{t.date}</dt>
              <dd>{formatFullDay(day)}</dd>
            </div>
          </dl>
          <p className={styles.honest}>{t.honest}</p>
        </div>
      </div>
    </article>
  );
}
