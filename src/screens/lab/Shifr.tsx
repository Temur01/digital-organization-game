import { Check, Eye, EyeOff, LockKeyhole, LockKeyholeOpen, Smartphone, Stamp, Wifi, X, Globe, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { applyEdits, CIPHER_TASKS, EDITS, SENTENCE, SIGNER, WIRE_MESSAGE, type CipherTask, type CipherTool } from '../../content/lab/shifr';
import { lab } from '../../content/uz/lab';
import { gradeCipher } from '../../lab/grade';
import { checkSeal, readersOf, sealText, type Seal, type WireNode } from '../../lab/seal';
import { countFlipped, flippedBits, hexToBits, sha256 } from '../../lab/sha256';
import { Choice } from './Choice';
import type { Experiment, StageProps } from './experiment';
import shared from './lab.module.css';
import styles from './shifr.module.css';

const t = lab.shifr;

/** Xeshning 256 biti. Almashgan katak yumaloq — rangsiz ham ajraladi */
export function BitGrid({ hash, base = hash }: { hash: string; base?: string }) {
  const flipped = flippedBits(hash, base);
  return (
    <div className={styles.bits} aria-hidden="true">
      {hexToBits(hash).map((on, i) => (
        <i key={i} data-on={on || undefined} data-flipped={flipped[i] || undefined} />
      ))}
    </div>
  );
}

const shortHash = (hash: string) => hash.slice(0, 16).replace(/(.{4})(?=.)/g, '$1 ');

function HashBench() {
  const [edits, setEdits] = useState<string[]>([]);
  const text = applyEdits(SENTENCE, edits);
  const base = sha256(SENTENCE);
  const hash = sha256(text);
  return (
    <div className={styles.hashBench}>
      <div className={styles.sheet}>
        <h2>{t.hashTitle}</h2>
        <p className={shared.note}>{t.hashLead}</p>
        <dl className={styles.texts}>
          <dt>{t.original}</dt>
          <dd>{SENTENCE}</dd>
          <dt>{t.now}</dt>
          <dd>{[...text].map((c, i) => (c === SENTENCE[i] ? c : <mark key={i}>{c}</mark>))}</dd>
        </dl>
        <Choice legend={t.edits} multi value={edits} onChange={setEdits} options={EDITS.map((e) => ({ value: e.id, label: e.label }))} />
      </div>
      <div className={styles.gridSide}>
        <BitGrid hash={hash} base={base} />
        <code className={styles.fullHash}>{hash}</code>
        <p role="status">{t.flipped(countFlipped(base, hash))}</p>
      </div>
    </div>
  );
}

const cipherText = sha256(WIRE_MESSAGE).slice(0, 28);

interface WireProps {
  encrypted: boolean;
  honest: boolean;
  /** null — javob hali ochilmagan */
  readers: WireNode[] | null;
}

function Wire({ encrypted, honest, readers }: WireProps) {
  const nodes: { id: 'phone' | WireNode; icon: LucideIcon; name: string }[] = [
    { id: 'phone', icon: Smartphone, name: t.nodes.phone },
    { id: 'wifi', icon: Wifi, name: t.nodes.wifi },
    { id: 'site', icon: Globe, name: honest ? t.nodes.site : t.nodes.fraud },
  ];
  const Lock = encrypted ? LockKeyhole : LockKeyholeOpen;
  return (
    <ol className={styles.wire} data-encrypted={encrypted || undefined}>
      {nodes.map(({ id, icon: Icon, name }) => {
        const reads = id !== 'phone' && readers?.includes(id);
        return (
          <li key={id}>
            <span className={styles.node}>
              <Icon size="1.6rem" aria-hidden="true" />
            </span>
            {id !== 'site' && <Lock className={styles.lockIcon} size="1.1rem" aria-hidden="true" />}
            <strong>{name}</strong>
            {id === 'phone' && <code>{WIRE_MESSAGE}</code>}
            {id !== 'phone' && readers && (
              <>
                <code data-hidden={!reads || undefined}>{reads ? WIRE_MESSAGE : cipherText}</code>
                <span className={styles.sees} data-reads={reads || undefined}>
                  {reads ? <Eye size="1.1em" aria-hidden="true" /> : <EyeOff size="1.1em" aria-hidden="true" />}
                  {reads ? t.reads : t.cannotRead}
                </span>
                {!reads && <small>{t.alsoSees}</small>}
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function WireBench() {
  const [scheme, setScheme] = useState<'http' | 'https'>('http');
  const [site, setSite] = useState<'honest' | 'fraud'>('honest');
  const encrypted = scheme === 'https';
  const honest = site === 'honest';
  const verdict = encrypted ? (honest ? 'closedHonest' : 'closedFraud') : honest ? 'openHonest' : 'openFraud';
  return (
    <div className={styles.wireBench}>
      <h2>{t.wireTitle}</h2>
      <Wire encrypted={encrypted} honest={honest} readers={readersOf(encrypted)} />
      <p role="status" className={shared.readout} data-tone={encrypted && honest ? 'right' : 'wrong'}>
        <span>{t.wireVerdict[verdict]}</span>
      </p>
      <div className={styles.controls}>
        <Choice
          legend={t.path}
          value={[scheme]}
          onChange={([v]) => setScheme(v!)}
          options={[
            { value: 'http', label: t.http },
            { value: 'https', label: t.https },
          ]}
        />
        <Choice
          legend={t.site}
          value={[site]}
          onChange={([v]) => setSite(v!)}
          options={[
            { value: 'honest', label: t.honest },
            { value: 'fraud', label: t.fraud },
          ]}
        />
      </div>
    </div>
  );
}

function SealCompare({ text, seal, signer, settled = true }: { text: string; seal: Seal; signer?: boolean; settled?: boolean }) {
  const hash = sha256(text);
  const same = hash === seal.digest;
  return (
    <dl className={styles.compare}>
      <dt>{t.sealHash}</dt>
      <dd>
        <code>{shortHash(seal.digest)}</code>
      </dd>
      <dt>{t.docHash}</dt>
      <dd data-bad={(settled && !same) || undefined}>
        <code>{shortHash(hash)}</code> {settled && (same ? <Check size="1.1em" aria-hidden="true" /> : <X size="1.1em" aria-hidden="true" />)}
      </dd>
      {signer && (
        <>
          <dt>{t.signer}</dt>
          <dd data-bad={!seal.signer || undefined}>
            {seal.signer ?? t.noSigner} {seal.signer ? <Check size="1.1em" aria-hidden="true" /> : <X size="1.1em" aria-hidden="true" />}
          </dd>
        </>
      )}
    </dl>
  );
}

function SealBench() {
  const [acts, setActs] = useState<('tamper' | 'reseal')[]>([]);
  const text = acts.includes('tamper') ? applyEdits(SENTENCE, ['amount']) : SENTENCE;
  const seal = acts.includes('reseal') ? sealText(text, null) : sealText(SENTENCE, SIGNER);
  const verdict = checkSeal(text, seal, SIGNER);
  return (
    <div className={styles.sealBench}>
      <div>
        <h2>{t.sealTitle}</h2>
        <p className={shared.note}>{t.sealLead}</p>
        <Choice
          legend={t.edits}
          multi
          stacked
          value={acts}
          onChange={setActs}
          options={[
            { value: 'tamper', label: t.tamper },
            { value: 'reseal', label: t.reseal },
          ]}
        />
      </div>
      <div className={styles.paper} data-verdict={verdict}>
        <p>{text}</p>
        <SealCompare text={text} seal={seal} signer />
        <span className={styles.stamp} aria-hidden="true">
          <Stamp size="1.6rem" />
        </span>
        <p role="status" className={styles.sealVerdict}>
          {t.verdict[verdict]}
        </p>
      </div>
    </div>
  );
}

const BENCHES = { hash: HashBench, wire: WireBench, seal: SealBench };
type BenchId = keyof typeof BENCHES;

function Free() {
  const [part, setPart] = useState<BenchId>('hash');
  const Bench = BENCHES[part];
  return (
    <>
      <Choice
        legend={t.partsLabel}
        value={[part]}
        onChange={([v]) => setPart(v!)}
        options={(Object.keys(BENCHES) as BenchId[]).map((id) => ({ value: id, label: t.parts[id] }))}
      />
      <Bench />
    </>
  );
}

/** Tanlangan qiymatlar; «tools» topshirig‘ida «ish:vosita» juftlari */
type Answer = string[];

function Stage({ task, answer, onChange, settled }: StageProps<CipherTask, Answer>) {
  const markFor = (id: string, right: boolean) => (settled ? (right ? 'right' : answer.includes(id) ? 'wrong' : undefined) : undefined);
  if (task.type === 'flip') {
    const base = sha256(SENTENCE);
    const hash = settled ? sha256(applyEdits(SENTENCE, [task.edit])) : base;
    return (
      <div className={styles.hashBench}>
        <Choice
          legend={t.predict}
          stacked
          disabled={settled}
          value={answer}
          onChange={onChange}
          options={task.options.map((o) => ({ value: o.id, label: o.label, mark: markFor(o.id, o.id === task.answer) }))}
        />
        <div className={styles.gridSide}>
          <BitGrid hash={hash} base={base} />
          <p>{settled ? t.flipped(countFlipped(base, hash)) : t.beforeCheck}</p>
        </div>
      </div>
    );
  }
  if (task.type === 'seal')
    return (
      <Choice
        legend={t.chooseDoc}
        stacked
        disabled={settled}
        value={answer}
        onChange={onChange}
        options={task.docs.map((d) => ({
          value: d.id,
          label: (
            <span className={styles.doc}>
              <span>
                <strong>{d.title}</strong>
                <span>{d.current}</span>
              </span>
              <SealCompare text={d.current} seal={sealText(d.sealed, SIGNER)} settled={settled} />
            </span>
          ),
          mark: markFor(d.id, d.id === task.answer),
        }))}
      />
    );
  if (task.type === 'wire') {
    const readers = readersOf(task.encrypted);
    const nodes: WireNode[] = ['wifi', 'site'];
    return (
      <div className={styles.wireBench}>
        <code className={styles.siteName}>{task.site}</code>
        <Wire encrypted={task.encrypted} honest={task.honest} readers={settled ? readers : null} />
        <Choice
          legend={t.whoReads}
          multi
          disabled={settled}
          value={answer}
          onChange={onChange}
          options={nodes.map((n) => ({
            value: n as string,
            label: n === 'site' && !task.honest ? t.nodes.fraud : t.nodes[n],
            mark: markFor(n, readers.includes(n)),
          }))}
        />
      </div>
    );
  }
  const tools: CipherTool[] = ['encrypt', 'hash', 'sign'];
  return (
    <div className={styles.jobs}>
      {task.jobs.map((job) => {
        const picked = answer.find((a) => a.startsWith(`${job.id}:`));
        return (
          <Choice
            key={job.id}
            legend={job.text}
            disabled={settled}
            value={picked ? [picked] : []}
            onChange={([v]) => onChange([...answer.filter((a) => a !== picked), v!])}
            options={tools.map((tool) => ({ value: `${job.id}:${tool}`, label: t.tools[tool], mark: markFor(`${job.id}:${tool}`, tool === job.answer) }))}
          />
        );
      })}
    </div>
  );
}

export const shifr: Experiment<CipherTask, Answer> = {
  id: 'shifr',
  tasks: CIPHER_TASKS,
  initial: () => [],
  ready: (task, a) => (task.type === 'tools' ? a.length === task.jobs.length : a.length > 0),
  grade: gradeCipher,
  Stage,
  Free,
};
