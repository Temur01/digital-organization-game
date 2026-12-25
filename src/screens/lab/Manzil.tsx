import { Search } from 'lucide-react';
import { useId, useState } from 'react';
import { ADDRESS_TASKS, BUILDER, TRUSTED, type AddressTask } from '../../content/lab/manzil';
import { lab } from '../../content/uz/lab';
import { asciiHost, compareOwner, gradeAddress, parseAddress, type AddressPiece } from '../../lab/address';
import { Choice } from './Choice';
import type { Experiment, StageProps } from './experiment';
import shared from './lab.module.css';
import styles from './manzil.module.css';

const t = lab.manzil;

/** Ajratilgan manzil: bo‘laklar bir-biriga ulangan, har birining vazifasi ostida */
export function Dissected({ url, preview }: { url: string; preview?: boolean }) {
  const parsed = parseAddress(url);
  if (!parsed) return null;
  return (
    <ol className={[styles.dissected, preview ? styles.preview : ''].join(' ')}>
      {parsed.pieces.map((p, i) => (
        <li key={i} data-role={p.role}>
          <span className={styles.piece}>
            <PieceText piece={p} />
          </span>
          <span className={styles.role}>
            <strong>{t.roles[p.role][0]}</strong>
            {!preview && <span>{t.roles[p.role][1]}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function PieceText({ piece }: { piece: AddressPiece }) {
  return (
    <>
      {piece.lead && <i>{piece.lead}</i>}
      {piece.text}
      {piece.trail && <i>{piece.trail}</i>}
    </>
  );
}

function Letters({ label, text }: { label: string; text: string }) {
  return (
    <div className={styles.letters}>
      <span>{label}</span>
      <span className="visually-hidden">{[...text].map((c) => (c.charCodeAt(0) > 127 ? `${c} (${t.cyrillic})` : c)).join(' ')}</span>
      <span className={styles.cells} aria-hidden="true">
        {[...text].map((c, i) => (
          <span key={i} data-foreign={c.charCodeAt(0) > 127 || undefined}>
            {c}
            {c.charCodeAt(0) > 127 && <small>{t.cyrillic}</small>}
          </span>
        ))}
      </span>
    </div>
  );
}

function Magnifier({ host }: { host: string }) {
  const technical = asciiHost(host);
  const name = host.replace('.example', '');
  return (
    <div className={styles.magnifier}>
      <Letters label={t.trusted} text={TRUSTED.replace('.example', '')} />
      <Letters label={t.here} text={name} />
      {technical !== host && (
        <p className={shared.note}>
          {t.technical}: <code>{technical}</code>. {t.technicalNote}
        </p>
      )}
    </div>
  );
}

function Free() {
  const [before, setBefore] = useState<string>(BUILDER.before[2]);
  const [owner, setOwner] = useState<string>(BUILDER.owner[1]);
  const [after, setAfter] = useState<string>(BUILDER.after[0]);
  const url = `https://${before}${owner}${after}`;
  const match = compareOwner(owner, TRUSTED);
  return (
    <>
      <p className={shared.note}>{t.zone}</p>
      <div className={styles.address} aria-label={t.bar} role="group">
        <span className={styles.plain}>{url}</span>
      </div>
      <Dissected url={url} />
      <p role="status" className={[shared.readout, styles.verdict].join(' ')} data-tone={match === 'same' ? 'right' : 'wrong'}>
        <span>
          {t.controls}: <strong>{owner}</strong>
        </span>
        <span>{t.match[match]}</span>
      </p>
      <div className={styles.builder}>
        <Choice
          legend={t.builder.before}
          mono
          stacked
          value={[before]}
          onChange={([v]) => setBefore(v!)}
          options={BUILDER.before.map((b) => ({ value: b, label: b || t.builder.none }))}
        />
        <Choice
          legend={t.builder.owner}
          mono
          stacked
          value={[owner]}
          onChange={([v]) => setOwner(v!)}
          options={BUILDER.owner.map((o) => ({ value: o, label: compareOwner(o, TRUSTED) === 'script' ? t.builder.cyrillic : o }))}
        />
        <Choice
          legend={t.builder.after}
          mono
          stacked
          value={[after]}
          onChange={([v]) => setAfter(v!)}
          options={BUILDER.after.map((a) => ({ value: a, label: a }))}
        />
      </div>
      {(match === 'script' || match === 'swap') && <Magnifier host={owner} />}
    </>
  );
}

interface Answer {
  piece: number | null;
  verdict: 'ours' | 'other' | null;
}

function Stage({ task, answer, onChange, settled }: StageProps<AddressTask, Answer>) {
  const [zoom, setZoom] = useState(false);
  const name = useId();
  const parsed = parseAddress(task.url)!;
  const truth = parsed.owner === TRUSTED ? 'ours' : 'other';
  return (
    <>
      <fieldset className={styles.pick} disabled={settled}>
        <legend>{t.pick}</legend>
        <div className={styles.address}>
          {parsed.pieces.map((p, i) =>
            p.role === 'scheme' ? (
              <span key={i} className={styles.scheme}>
                <PieceText piece={p} />
              </span>
            ) : (
              <label
                key={i}
                className={styles.pickable}
                data-mark={settled ? (p.role === 'owner' ? 'right' : answer.piece === i ? 'wrong' : undefined) : undefined}
              >
                <input type="radio" name={name} checked={answer.piece === i} onChange={() => onChange({ ...answer, piece: i })} />
                <span>
                  <PieceText piece={p} />
                </span>
              </label>
            ),
          )}
        </div>
      </fieldset>
      {settled ? (
        <Dissected url={task.url} />
      ) : (
        <button type="button" className={styles.zoom} aria-expanded={zoom} onClick={() => setZoom(!zoom)}>
          <Search size="1.1em" aria-hidden="true" /> {t.magnify}
        </button>
      )}
      {(zoom || (settled && parsed.owner !== TRUSTED && compareOwner(parsed.owner, TRUSTED) !== 'other')) && (
        <Magnifier host={zoom && !settled ? parsed.host : parsed.owner} />
      )}
      <Choice
        legend={t.verdict}
        disabled={settled}
        value={answer.verdict ? [answer.verdict] : []}
        onChange={([v]) => onChange({ ...answer, verdict: v! })}
        options={(['ours', 'other'] as const).map((v) => ({
          value: v,
          label: t[v],
          mark: settled ? (v === truth ? 'right' : answer.verdict === v ? 'wrong' : undefined) : undefined,
        }))}
      />
    </>
  );
}

export const manzil: Experiment<AddressTask, Answer> = {
  id: 'manzil',
  tasks: ADDRESS_TASKS,
  initial: () => ({ piece: null, verdict: null }),
  ready: (_task, a) => a.piece !== null && a.verdict !== null,
  grade: (task, a) => gradeAddress(task.url, TRUSTED, a.piece, a.verdict),
  Stage,
  Free,
};
