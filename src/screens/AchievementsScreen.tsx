import { Check, Circle, Printer } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  achievementsOf,
  CERTIFICATE_LEVEL,
  certificateStatus,
  GROUPS,
  nearest,
  type Achievement,
  type AchievementGroup,
  type CertificateStatus,
} from '../achievements/engine';
import { Certificate } from '../achievements/Certificate';
import { Seal } from '../achievements/Seal';
import styles from '../achievements/achievements.module.css';
import sheet from '../achievements/certificate.module.css';
import { useAuthStore } from '../app/auth';
import { usePlayer, usePlayerName } from '../app/hooks';
import { useGameStore } from '../app/store';
import { ACHIEVEMENT_TEXT, achievements as t, certificate as c, GROUP_TEXT } from '../content/uz/achievements';
import { FIELD_LABELS } from '../content/uz/training';
import { dayKey } from '../progress/dates';
import { percent } from '../progress/mastery';
import { Button } from '../ui/Button';
import { TrainingPage } from '../ui/ops/TrainingPage';

const progressText = (a: Achievement) => t.progress(a.value, a.target, a.unit === 'percent');

export function AchievementsScreen() {
  const progress = useGameStore((s) => s.progress);
  const list = useMemo(() => achievementsOf(progress), [progress]);
  const status = useMemo(() => certificateStatus(progress), [progress]);
  const keepSeals = useGameStore((s) => s.keepSeals);
  const close = nearest(list);
  const earned = list.filter((a) => a.earned).length;

  useEffect(() => keepSeals(list.filter((a) => a.earned).map((a) => a.id)), [list, keepSeals]);

  return (
    <TrainingPage title={t.title} lead={t.lead} aside={<p className={styles.total}>{t.earnedCount(earned, list.length)}</p>}>
      <div className={styles.top}>
        <CertificatePanel status={status} />
        <section className={styles.nearest} aria-labelledby="nearest-heading">
          <h2 id="nearest-heading">{t.nearest}</h2>
          {close.length > 0 ? (
            <ul>
              {close.map((a) => (
                <li key={a.id}>
                  <Seal tier={a.tier} earned={false} share={a.value / a.target} />
                  <span>
                    <strong>{ACHIEVEMENT_TEXT[a.id].name}</strong>
                    <span className={styles.value}>{progressText(a)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>{earned === list.length ? t.allEarned : t.nearestEmpty}</p>
          )}
        </section>
      </div>

      <div className={styles.groups}>
        {GROUPS.map((group) => (
          <Group key={group} group={group} items={list.filter((a) => a.group === group)} />
        ))}
      </div>
    </TrainingPage>
  );
}

function useOpenGroup() {
  const goTo = useGameStore((s) => s.goTo);
  const openAux = useGameStore((s) => s.openAux);
  const openCharacterSelect = useGameStore((s) => s.openCharacterSelect);
  const hasCharacter = useGameStore((s) => s.progress.selectedCharacter !== null);
  return (group: AchievementGroup) => {
    if (group === 'missions') return hasCharacter ? goTo('map') : openCharacterSelect();
    if (group === 'quizzes') return openAux('quiz');
    goTo(group === 'habit' ? 'daily' : 'hub');
  };
}

function Group({ group, items }: { group: AchievementGroup; items: Achievement[] }) {
  const open = useOpenGroup();
  const earned = items.filter((a) => a.earned).length;
  const id = `group-${group}`;
  return (
    <section className={styles.group} aria-labelledby={id}>
      <header>
        <h2 id={id}>{GROUP_TEXT[group].name}</h2>
        <p>
          <span aria-hidden="true">{t.groupCount(earned, items.length)}</span>
          <span className="visually-hidden">{t.groupCountLabel(earned, items.length)}</span>
        </p>
        <Button variant="ghost" className={styles.go} onClick={() => open(group)}>
          {GROUP_TEXT[group].go}
        </Button>
      </header>
      <ul>
        {items.map((a) => (
          <li key={a.id} className={a.earned ? styles.itemEarned : undefined}>
            <Seal tier={a.tier} earned={a.earned} share={a.value / a.target} />
            <div>
              <h3>{ACHIEVEMENT_TEXT[a.id].name}</h3>
              <p>{ACHIEVEMENT_TEXT[a.id].how}</p>
              <p className={styles.value}>
                {a.earned ? (
                  t.earned
                ) : (
                  <>
                    <span className="visually-hidden">{t.notEarned}. </span>
                    {progressText(a)}
                  </>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CertificatePanel({ status }: { status: CertificateStatus }) {
  const player = usePlayer();
  const { fromProfile, full } = usePlayerName();
  const canSignIn = useAuthStore((s) => s.configured);
  const goTo = useGameStore((s) => s.goTo);
  const openAux = useGameStore((s) => s.openAux);
  const open = useOpenGroup();
  const need = CERTIFICATE_LEVEL * 100;
  const missionsMet = status.missingMissions.length === 0;
  const shieldMet = percent(status.shield) >= need;

  if (status.ready) {
    const paper = <Certificate name={fromProfile ? full : player.name} day={dayKey()} status={status} />;
    return (
      <section className={styles.certificate} aria-labelledby="certificate-heading">
        <h2 id="certificate-heading">{c.heading}</h2>
        <p>{c.ready}</p>
        <div className={styles.preview} role="group" aria-label={c.previewLabel}>
          {paper}
        </div>
        <p className={styles.muted}>{c.honest}</p>
        {!fromProfile && <p className={styles.muted}>{c.guest(player.name)}</p>}
        <div className={styles.actions}>
          <Button onClick={() => window.print()}>
            <Printer size="1.1em" aria-hidden="true" /> {c.print}
          </Button>
          {!fromProfile && canSignIn && (
            <Button variant="secondary" onClick={() => openAux('auth')}>
              {c.signIn}
            </Button>
          )}
        </div>
        {createPortal(<div className={sheet.printOnly}>{paper}</div>, document.body)}
      </section>
    );
  }

  return (
    <section className={styles.certificate} aria-labelledby="certificate-heading">
      <h2 id="certificate-heading">{c.heading}</h2>
      <p>{c.locked}</p>
      <ul className={styles.needs}>
        <li>
          <NeedHead met={missionsMet} title={c.missions} value={t.progress(status.missionsDone, status.missionsTotal, false)} />
          {missionsMet ? (
            <p>{c.missionsMet}</p>
          ) : (
            <>
              <p>{c.missionsLeft(status.missingMissions.length)}</p>
              <ul className={styles.names}>
                {status.missingMissions.map((m) => (
                  <li key={m.id}>{m.title}</li>
                ))}
              </ul>
              <Button variant="secondary" onClick={() => open('missions')}>
                {c.toMap}
              </Button>
            </>
          )}
        </li>
        <li>
          <NeedHead met={shieldMet} title={c.shield} value={t.progress(percent(status.shield), need, true)} />
          {shieldMet ? (
            <p>{c.shieldMet}</p>
          ) : (
            <>
              <p>{c.shieldLeft(percent(status.shield), need)}</p>
              <ul className={styles.names}>
                {status.weakFields.map(({ field, level }) => (
                  <li key={field}>
                    {FIELD_LABELS[field].name} <span className={styles.value}>{percent(level)}%</span>
                  </li>
                ))}
              </ul>
              <Button variant="secondary" onClick={() => goTo('daily')}>
                {c.toDaily}
              </Button>
            </>
          )}
        </li>
      </ul>
    </section>
  );
}

function NeedHead({ met, title, value }: { met: boolean; title: string; value: string }) {
  const Icon = met ? Check : Circle;
  return (
    <div className={[styles.needHead, met ? styles.met : ''].join(' ')}>
      <Icon size="1.2em" aria-hidden="true" />
      <h3>{title}</h3>
      <span className="visually-hidden">{met ? c.met : c.notMet}. </span>
      <span className={styles.value}>{value}</span>
    </div>
  );
}
