import { motion } from 'motion/react';
import { usePlayer, useScreenHeading } from '../app/hooks';
import { useGameStore } from '../app/store';
import { previousMissionTitle } from '../app/transitions';
import { rankFor, ui } from '../content/uz/ui';
import { MISSION_LIST } from '../missions/data';
import { groups } from '../content/uz/community';
import { account } from '../content/uz/extra';
import { training } from '../content/uz/training';
import { AccountChip } from '../ui/AccountChip';
import { prefersReducedMotion, SHAKE } from '../ui/anim';
import { Button } from '../ui/Button';
import { CharacterArt } from '../ui/CharacterArt';
import { Stars } from '../ui/Stars';
import { JourneySteps } from '../ui/JourneySteps';
import type { Mission } from '../types/models';
import styles from './screens.module.css';

/** Elementni ko‘rinadigan joyga olib keladi va unga fokus beradi */
function reveal(id: string, block: ScrollLogicalPosition): void {
  const target = document.getElementById(id);
  target?.scrollIntoView({ block, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  target?.focus({ preventScroll: true });
}

function MissionCard({ mission: m, index }: { mission: Mission; index: number }) {
  const p = useGameStore((s) => s.progress.missions[m.id]);
  const openBriefing = useGameStore((s) => s.openBriefing);
  const locked = p.status === 'locked';
  const prev = previousMissionTitle(m.id);
  const statusText = locked ? ui.map.locked : p.status === 'completed' ? ui.map.completed : ui.map.available;
  return (
    <motion.li
      className={styles.roomNodeItem}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 24, delay: 0.05 + index * 0.05 }}
    >
      <motion.button
        type="button"
        id={`mission-${m.id}`}
        whileHover={locked ? undefined : { y: -6 }}
        whileTap={locked ? { x: [0, -6, 6, -4, 4, 0], transition: { x: SHAKE } } : { scale: 0.98 }}
        className={[styles.roomNode, styles[`room_${p.status}`]].join(' ')}
        aria-disabled={locked || undefined}
        aria-describedby={locked ? `hint-${m.id}` : undefined}
        onClick={() => !locked && openBriefing(m.id)}
      >
        <span className={styles.roomTop}>
          <span className={styles.roomNumber}>{ui.map.missionNumber(m.order)}</span>
          <span className={[styles.statusChip, styles[`status_${p.status}`]].join(' ')}>
            {locked && <span aria-hidden="true">🔒 </span>}
            {statusText}
          </span>
        </span>
        <span className={styles.roomHead}>
          <span className={styles.roomIcon} aria-hidden="true">
            {m.icon}
          </span>
          <span>
            <span className={styles.roomTitle}>{m.title}</span>
            <span className={styles.roomSubtitle}>{m.subtitle}</span>
          </span>
        </span>
        <span className={styles.roomMeta}>
          <span className={styles.metaChip}>{m.topicLabel}</span>
        </span>
        <span className={styles.roomFooter}>
          <span className={styles.difficulty}>
            <span className="visually-hidden">{ui.briefing.difficulty}: </span>
            {[0, 1, 2].map((d) => (
              <span key={d} aria-hidden="true" className={d <= m.difficulty ? styles.diffOn : styles.diffOff} />
            ))}
            <span className={styles.diffLabel}>{ui.difficulty[m.difficulty]}</span>
          </span>
          {p.status === 'completed' ? (
            <span className={styles.roomStars}>
              <Stars value={p.bestStars} size="md" />
            </span>
          ) : (
            <span className={styles.minutes}>{ui.briefing.duration(m.minutes)}</span>
          )}
        </span>
      </motion.button>
      {locked && prev && (
        <p id={`hint-${m.id}`} className="visually-hidden">
          {ui.map.lockedHint(prev)}
        </p>
      )}
    </motion.li>
  );
}

export function MissionMapScreen() {
  const progress = useGameStore((s) => s.progress);
  const storageAvailable = useGameStore((s) => s.storageAvailable);
  const openBriefing = useGameStore((s) => s.openBriefing);
  const openCharacterSelect = useGameStore((s) => s.openCharacterSelect);
  const openSettings = useGameStore((s) => s.openSettings);
  const goTo = useGameStore((s) => s.goTo);
  const openAux = useGameStore((s) => s.openAux);
  const player = usePlayer();
  const heading = useScreenHeading<HTMLHeadingElement>();
  const maxStars = MISSION_LIST.length * 3;
  const totalStars = MISSION_LIST.reduce((sum, m) => sum + progress.missions[m.id].bestStars, 0);
  const nextMission = MISSION_LIST.find((m) => progress.missions[m.id].status === 'available');
  const currentChapter = nextMission ? ui.map.chapters.findIndex((c) => nextMission.order <= c.to) : -1;
  const chapters = ui.map.chapters.map((chapter, c) => {
    const from = c === 0 ? 0 : ui.map.chapters[c - 1]!.to;
    const missions = MISSION_LIST.filter((m) => m.order > from && m.order <= chapter.to);
    return { ...chapter, missions, done: missions.filter((m) => progress.missions[m.id].status === 'completed').length };
  });
  const { current: rank, next: nextRank } = rankFor(totalStars);

  return (
    <main className={[styles.page, styles.pageWide].join(' ')}>
      <JourneySteps current={1} />
      <div className={styles.mapLayout}>
        <section className={styles.mapMain} aria-labelledby="map-heading">
          <header className={styles.pageHeader}>
            <span className={styles.pill}>
              <span className={styles.pillDot} aria-hidden="true" /> {ui.map.eyebrow}
            </span>
            <h1 id="map-heading" ref={heading} tabIndex={-1}>
              {ui.map.heading}
            </h1>
            <p className={styles.lead}>{ui.map.lead}</p>
          </header>
          {!storageAvailable && <p className={styles.warning}>{ui.map.storageWarning}</p>}

          <section className={styles.nextCard} aria-labelledby="next-heading">
            <span className={styles.nextIcon} aria-hidden="true">
              {nextMission ? nextMission.icon : '🏆'}
            </span>
            <div className={styles.nextBody}>
              {nextMission && (
                <p className={styles.eyebrow}>
                  {ui.map.next} · {ui.map.missionNumber(nextMission.order)} · {ui.map.chapters[currentChapter]?.title}
                </p>
              )}
              <h2 id="next-heading">{nextMission ? nextMission.title : ui.map.allDone}</h2>
              <p className={styles.nextText}>{nextMission ? nextMission.subtitle : ui.map.allDoneText}</p>
              {nextMission && (
                <div className={styles.roomMeta}>
                  <span className={styles.metaChip}>{nextMission.topicLabel}</span>
                  <span className={styles.metaChip}>{ui.briefing.duration(nextMission.minutes)}</span>
                </div>
              )}
            </div>
            <div className={styles.nextActions}>
              <Button className={styles.ctaBig} onClick={() => (nextMission ? openBriefing(nextMission.id) : openAux('quiz'))}>
                {nextMission ? ui.map.startNext : account.quiz} <span aria-hidden="true">→</span>
              </Button>
              {nextMission && (
                <Button variant="ghost" onClick={() => reveal(`mission-${nextMission.id}`, 'center')}>
                  {ui.map.showOnMap} <span aria-hidden="true">↓</span>
                </Button>
              )}
            </div>
          </section>

          <nav className={styles.chapterNav} aria-label={ui.map.jumpTo}>
            {chapters.map((chapter, c) => (
              <button
                key={chapter.title}
                type="button"
                className={[styles.chapterJump, styles[`chapter${c}`]].join(' ')}
                aria-current={c === currentChapter || undefined}
                onClick={() => reveal(`chapter-${c}`, 'start')}
              >
                <span className={styles.chapterJumpTitle}>{chapter.title}</span>
                <span className={styles.chapterJumpCount}>{ui.map.chapterProgress(chapter.done, chapter.missions.length)}</span>
                <span className={styles.chapterJumpTrack} aria-hidden="true">
                  <span style={{ width: `${(chapter.done / chapter.missions.length) * 100}%` }} />
                </span>
              </button>
            ))}
          </nav>

          {chapters.map(({ missions, done, ...chapter }, c) => {
            return (
              <section key={chapter.title} className={[styles.chapter, styles[`chapter${c}`]].join(' ')} aria-labelledby={`chapter-${c}`}>
                <header className={styles.chapterHead}>
                  <span className={styles.chapterNumber} aria-hidden="true">
                    {c + 1}
                  </span>
                  <div>
                    <h2 id={`chapter-${c}`} tabIndex={-1}>
                      {chapter.title}
                    </h2>
                    {c === currentChapter && <span className={styles.chapterHere}>{ui.map.here}</span>}
                    <p>{chapter.text}</p>
                  </div>
                  <span className={styles.chapterProgress}>{ui.map.chapterProgress(done, missions.length)}</span>
                </header>
                <ol className={styles.missionGrid}>
                  {missions.map((m, i) => (
                    <MissionCard key={m.id} mission={m} index={i} />
                  ))}
                </ol>
              </section>
            );
          })}
        </section>

        <motion.aside
          className={styles.sidePanel}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 22, delay: 0.2 }}
        >
          <div className={styles.sideArt} aria-hidden="true">
            <span className={styles.characterGlow} />
            <CharacterArt character={player} height="100%" float />
          </div>
          <p className={styles.sideName}>{player.name}</p>
          <p className={styles.sideRole}>{player.role}</p>
          <div className={styles.rankCard}>
            <span className={styles.rankIcon} aria-hidden="true">
              {rank.icon}
            </span>
            <span>
              <span className={styles.rankLabel}>{ui.map.rank}</span>
              <strong className={styles.rankName}>{rank.name}</strong>
            </span>
            <span className={styles.rankStars}>
              ★ {ui.map.totalStars(totalStars, maxStars)}
              <span className="visually-hidden"> {ui.map.starsLabel}</span>
            </span>
          </div>
          <div className={styles.rankTrack} aria-hidden="true">
            <motion.div
              className={styles.rankFill}
              initial={{ width: 0 }}
              animate={{ width: `${(totalStars / maxStars) * 100}%` }}
              transition={{ duration: 1, delay: 0.5, ease: 'easeOut' }}
            />
          </div>
          <p className={styles.rankNext}>{nextRank ? ui.map.nextRank(nextRank.min - totalStars, nextRank.name) : ui.map.maxRank}</p>
          <div className={styles.menu}>
            <AccountChip />
            <Button onClick={() => goTo('hub')}>
              <span aria-hidden="true">🛡️</span> {training.title}
            </Button>
            <Button variant="secondary" onClick={() => openAux('quiz')}>
              <span aria-hidden="true">🧠</span> {account.quiz}
            </Button>
            <Button variant="secondary" onClick={() => openAux('leaderboard')}>
              <span aria-hidden="true">🏆</span> {account.leaderboard}
            </Button>
            <Button variant="secondary" onClick={() => openAux('groups')}>
              <span aria-hidden="true">🤝</span> {groups.title}
            </Button>
            <Button variant="secondary" onClick={openCharacterSelect}>
              {ui.map.changeCharacter}
            </Button>
            <Button variant="secondary" onClick={openSettings}>
              {ui.title.settings}
            </Button>
            <Button variant="ghost" onClick={() => goTo('title')}>
              {ui.map.mainMenu}
            </Button>
          </div>
        </motion.aside>
      </div>
    </main>
  );
}
