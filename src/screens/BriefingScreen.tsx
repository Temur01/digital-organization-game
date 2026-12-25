import { motion } from 'motion/react';
import { useEffect } from 'react';
import { enterFullscreen } from '../app/fullscreen';
import { loadGameScreen } from '../app/lazyScreens';
import { usePlayer, useScreenHeading } from '../app/hooks';
import { useGameStore } from '../app/store';
import { ui } from '../content/uz/ui';
import { MISSIONS } from '../missions/data';
import { Button } from '../ui/Button';
import { CharacterArt } from '../ui/CharacterArt';
import { JourneySteps } from '../ui/JourneySteps';
import styles from './screens.module.css';

export function BriefingScreen() {
  const id = useGameStore((s) => s.briefingMissionId);
  const startMission = useGameStore((s) => s.startMission);
  const fullscreenOnStart = useGameStore((s) => s.progress.settings.fullscreen ?? true);
  const goTo = useGameStore((s) => s.goTo);
  const player = usePlayer();
  const heading = useScreenHeading<HTMLHeadingElement>();
  const mission = id ? MISSIONS[id] : null;
  // 3D sahna kodi brifing paytida oldindan yuklanadi — «Boshlash» darhol ishlaydi
  useEffect(() => void loadGameScreen().catch(() => undefined), []);
  if (!mission) return null;
  const fact = mission.facts[Math.floor(Date.now() / 60000) % mission.facts.length];
  const storyDelay = (i: number) => 0.15 + i * 0.12;

  return (
    <main className={[styles.page, styles.pageWide].join(' ')}>
      <JourneySteps current={2} onStep={{ 1: () => goTo('map') }} />
      <div className={styles.briefingLayout}>
        <article className={styles.briefing}>
          <div className={styles.briefingHead}>
            <motion.span
              aria-hidden="true"
              className={styles.missionTile}
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 12 }}
            >
              {mission.icon}
            </motion.span>
            <div>
              <p className={styles.eyebrow}>{ui.briefing.eyebrow}</p>
              <h1 ref={heading} tabIndex={-1}>
                {mission.title}
              </h1>
              <p className={styles.subtitle}>{mission.subtitle}</p>
            </div>
          </div>

          <ul className={styles.chips}>
            <li className={styles.metaChip}>
              ⚠ {ui.briefing.threat}: {mission.topicLabel}
            </li>
            <li className={styles.metaChip}>
              🎚 {ui.briefing.difficulty}: {ui.difficulty[mission.difficulty]}
            </li>
            <li className={styles.metaChip}>⏱ {ui.briefing.duration(mission.minutes)}</li>
          </ul>

          <div className={styles.briefingGroups}>
            <section aria-labelledby="b-story">
              <h2 id="b-story">{ui.briefing.story}</h2>
              <div className={styles.story}>
                {mission.briefing.map((t, i) => (
                  <motion.p key={t} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: storyDelay(i) }}>
                    {t}
                  </motion.p>
                ))}
              </div>
              <aside className={styles.factCard}>
                <span className={styles.factIcon} aria-hidden="true">
                  💡
                </span>
                <span>
                  <strong>{ui.briefing.didYouKnow}</strong> {fact}
                </span>
              </aside>
            </section>

            <section aria-labelledby="b-objectives">
              <h2 id="b-objectives">{ui.briefing.objectives}</h2>
              <ul className={styles.objectives}>
                {mission.objectives.map((o, i) => (
                  <motion.li
                    key={o.id}
                    className={o.optional ? styles.objectiveBonus : undefined}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + i * 0.06 }}
                  >
                    <span aria-hidden="true" className={styles.objectiveBullet}>
                      {o.optional ? '⭐' : '🎯'}
                    </span>
                    <span>{o.label}</span>
                    {o.optional && <span className={styles.bonusChip}>{ui.briefing.optional}</span>}
                  </motion.li>
                ))}
              </ul>
              <h2>{ui.briefing.controlsTitle}</h2>
              <div className={styles.controls}>
                {ui.briefing.controls.map(([key, label]) => (
                  <span key={key} className={styles.control}>
                    <kbd>{key}</kbd> {label}
                  </span>
                ))}
              </div>
            </section>
          </div>
          <p className={styles.simNote}>🔒 {ui.common.simulationNote}</p>
          <div className={[styles.actions, styles.briefingActions].join(' ')}>
            <Button variant="ghost" onClick={() => goTo('map')}>
              ← {ui.briefing.backToMap}
            </Button>
            <Button
              className={[styles.ctaBig, styles.pulseButton].join(' ')}
              onClick={() => {
                // To‘liq ekran faqat bosish ichida ruxsat etiladi — shuning uchun shu yerda, missiyadan oldin
                if (fullscreenOnStart) void enterFullscreen();
                startMission(mission.id);
              }}
            >
              <span aria-hidden="true">▶</span> {ui.briefing.start}
            </Button>
          </div>
        </article>

        <motion.div
          className={styles.briefingArt}
          aria-hidden="true"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 140, damping: 18, delay: 0.2 }}
        >
          <motion.p
            className={styles.speech}
            initial={{ opacity: 0, scale: 0.6, x: '-50%', y: 10 }}
            animate={{ opacity: 1, scale: 1, x: '-50%', y: 0 }}
            transition={{ delay: 0.4, type: 'spring', stiffness: 300, damping: 14 }}
          >
            {player.quote}
          </motion.p>
          <span className={styles.characterGlow} />
          <CharacterArt character={player} height="100%" float />
        </motion.div>
      </div>
    </main>
  );
}
