import { Award, Brain, Check, ChevronRight, Crosshair, Flame, FlaskConical, MonitorDot, ScanSearch, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../app/store';
import { FIELD_LABELS, FIELD_MODE, MODES, training as t, type TrainingMode } from '../content/uz/training';
import { bestsOf } from '../progress/activities';
import { dayKey } from '../progress/dates';
import { fieldLevel, percent, shieldLevel, weakestField } from '../progress/mastery';
import { dueQuestions } from '../progress/review';
import { currentStreak } from '../progress/streak';
import { FIELDS, type DefenseField } from '../types/activity';
import { Button } from '../ui/Button';
import { FIELD_ICONS } from '../ui/ops/fieldIcons';
import { GirihShield } from '../ui/ops/GirihShield';
import { TrainingPage } from '../ui/ops/TrainingPage';
import styles from './hub.module.css';

const ICONS: Record<TrainingMode['screen'], LucideIcon> = {
  soc: MonitorDot,
  cases: ScanSearch,
  lab: FlaskConical,
  shooting: Crosshair,
  quiz: Brain,
  achievements: Award,
};

export function HubScreen() {
  const progress = useGameStore((s) => s.progress);
  const goTo = useGameStore((s) => s.goTo);
  const openAux = useGameStore((s) => s.openAux);
  const [pointed, setPointed] = useState<DefenseField | null>(null);

  const today = dayKey();
  const doneToday = !!progress.dailyDays?.includes(today);
  const streak = currentStreak(progress.dailyDays, today);
  const due = dueQuestions(progress.review, today).length;
  const { mastery } = progress;
  const shield = percent(shieldLevel(mastery));
  const weakest = weakestField(mastery);
  const strong = fieldLevel(mastery, weakest) >= 0.8;
  const advice = MODES.find((m) => m.screen === FIELD_MODE[weakest])!;

  const open = (screen: TrainingMode['screen']) => (screen === 'quiz' || screen === 'shooting' ? openAux(screen) : goTo(screen));
  const home = progress.selectedCharacter ? 'map' : 'title';

  return (
    <TrainingPage title={t.title} lead={t.lead} onBack={() => goTo(home)} backLabel={home === 'map' ? t.toMap : t.toTitle}>
      <div className={styles.layout}>
        <section className={styles.shieldPanel} aria-labelledby="shield-heading">
          <div className={styles.shieldArt}>
            <GirihShield mastery={mastery} active={pointed} label={t.shield.label(shield)} />
          </div>
          <div className={styles.shieldBody}>
            <h2 id="shield-heading" className={styles.shieldHeading}>
              {t.shield.heading}
            </h2>
            <p className={styles.strength} aria-hidden="true">
              <strong>{shield}%</strong> {t.shield.strength}
            </p>
            <ul className={styles.fields} aria-label={t.shield.fields} onPointerLeave={() => setPointed(null)}>
              {FIELDS.map((f) => {
                const pct = percent(fieldLevel(mastery, f));
                const Icon = FIELD_ICONS[f];
                return (
                  <li key={f} className={pointed === f ? styles.fieldOn : undefined} onPointerEnter={() => setPointed(f)}>
                    <Icon className={styles.fieldIcon} aria-hidden="true" strokeWidth={1.8} />
                    <span>{FIELD_LABELS[f].name}</span>
                    <span className={styles.fieldTrack} aria-hidden="true">
                      <span style={{ width: `${pct}%` }} />
                    </span>
                    <span className={styles.fieldPct}>{pct}%</span>
                  </li>
                );
              })}
            </ul>
            {shield === 0 ? (
              <p className={styles.advice}>{t.shield.empty}</p>
            ) : (
              <div className={styles.advice}>
                <p>{strong ? t.shield.strong : t.shield.weak(FIELD_LABELS[weakest].name)}</p>
                {!strong && (
                  <Button variant="secondary" onClick={() => open(advice.screen)}>
                    {advice.title}
                  </Button>
                )}
              </div>
            )}
          </div>
        </section>

        <div className={styles.work}>
          <section className={[styles.daily, doneToday ? styles.dailyDone : ''].join(' ')} aria-labelledby="daily-heading">
            <div className={styles.dailyBody}>
              <h2 id="daily-heading">{t.daily.title}</h2>
              <p>{doneToday ? t.daily.done : t.daily.text}</p>
              <p className={styles.dailyFacts}>
                <span>
                  {doneToday ? <Check size="1.1em" aria-hidden="true" /> : <Flame size="1.1em" aria-hidden="true" />} {t.daily.streak(streak)}
                </span>
                {due > 0 && !doneToday && <span>{t.daily.due(due)}</span>}
              </p>
            </div>
            <Button variant={doneToday ? 'secondary' : 'primary'} onClick={() => goTo('daily')}>
              {doneToday ? t.daily.open : t.daily.start}
            </Button>
          </section>

          <section className={styles.modesPanel} aria-labelledby="modes-heading">
            <h2 id="modes-heading" className={styles.modesHeading}>
              {t.modesHeading}
            </h2>
            <ul className={styles.modes}>
              {MODES.map((m) => {
                const Icon = ICONS[m.screen];
                const done = m.track ? Math.min(m.track.total, bestsOf(progress.activities, m.track.kind).filter((b) => b.stars > 0).length) : 0;
                return (
                  <li key={m.screen}>
                    <button type="button" className={styles.mode} onClick={() => open(m.screen)}>
                      <Icon className={styles.modeIcon} aria-hidden="true" strokeWidth={1.6} />
                      <span className={styles.modeBody}>
                        <strong>{m.title}</strong>
                        <span>{m.text}</span>
                      </span>
                      <span className={styles.modeMeta}>
                        <span>{m.length}</span>
                        {m.track && (
                          <span className={styles.modeProgress}>
                            <span className={styles.pips} aria-hidden="true">
                              {Array.from({ length: m.track.total }, (_, i) => (
                                <span key={i} className={i < done ? styles.pipOn : undefined} />
                              ))}
                            </span>
                            {t.progress(done, m.track.total)}
                          </span>
                        )}
                      </span>
                      <ChevronRight className={styles.modeGo} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </TrainingPage>
  );
}
