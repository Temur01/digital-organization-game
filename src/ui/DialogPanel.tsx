import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useVoiceLabel } from '../app/hooks';
import { useGameStore } from '../app/store';
import { speak, stopSpeaking, type VoiceKind } from '../app/voice';
import { CHARACTER_VOICE, SPEAKER_VOICE } from '../content/characters';
import { ui } from '../content/uz/ui';
import type { Character, Dialog } from '../types/models';
import type { Portrait } from '../game/wardrobe';
import { CharacterAvatar, LivePortrait } from './CharacterArt';
import { prefersReducedMotion } from './anim';
import { Button } from './Button';
import { Modal } from './Modal';
import styles from './ui.module.css';

const CHARS_PER_SECOND = 55;

/** Matn harfma-harf yoziladi. Tugma birinchi bosilganda yozuv darhol tugaydi. */
function useTypewriter(text: string) {
  const [count, setCount] = useState(() => (prefersReducedMotion() ? text.length : 0));
  useEffect(() => {
    if (prefersReducedMotion()) {
      setCount(text.length);
      return;
    }
    setCount(0);
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const n = Math.min(text.length, Math.floor(((performance.now() - t0) / 1000) * CHARS_PER_SECOND));
      setCount(n);
      if (n >= text.length) window.clearInterval(id);
    }, 16);
    return () => window.clearInterval(id);
  }, [text]);
  return { shown: text.slice(0, count), done: count >= text.length, finish: () => setCount(text.length) };
}

interface DialogPanelProps {
  dialog: Dialog;
  player: Character;
  /** Rasmli NPC’lar: ism → illyustratsiya */
  npcs?: Record<string, { art: string; faceX: number; voice?: 'male' | 'female' }>;
  /** Tayyor bo‘lgan portretlar: ism yoki 'player' */
  portraits?: Record<string, Portrait>;
  /** Hozir kim gapiryapti — sahnadagi hamkasb shunga qarab jonlanadi */
  onSpeak?(speaker: string | null): void;
  onClose(): void;
}

export function DialogPanel({ dialog, player, npcs, portraits, onSpeak, onClose }: DialogPanelProps) {
  const playerName = player.name;
  const [index, setIndex] = useState(0);
  const line = dialog.lines[index];
  const typing = useTypewriter(line?.text ?? '');
  const voiceOn = useGameStore((s) => s.progress.settings.voice ?? true);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const canSpeak = useVoiceLabel() !== null;
  const lineText = line?.text ?? '';
  const lineSpeaker = line?.speaker ?? '';
  const voiceKind: VoiceKind = lineSpeaker === 'player' ? CHARACTER_VOICE[player.id] : (npcs?.[lineSpeaker]?.voice ?? SPEAKER_VOICE[lineSpeaker] ?? 'neutral');

  // Har bir yangi qatorni ovozli o‘qiymiz; qator almashganda yoki oyna yopilganda to‘xtatamiz
  useEffect(() => {
    if (!voiceOn || !canSpeak || !lineText) return;
    speak(lineText, voiceKind);
    return () => stopSpeaking();
  }, [lineText, voiceKind, voiceOn, canSpeak]);

  const speaking = typing.done ? null : lineSpeaker;
  useEffect(() => onSpeak?.(speaking), [speaking, onSpeak]);
  useEffect(() => () => onSpeak?.(null), [onSpeak]);

  if (!line) return null;
  const portrait = portraits?.[line.speaker];
  const isPlayer = line.speaker === 'player';
  const speaker = isPlayer ? playerName : line.speaker;
  const last = index === dialog.lines.length - 1;
  const initial = speaker.charAt(0) === '«' ? speaker.charAt(1) : speaker.charAt(0);

  const advance = () => {
    if (!typing.done) typing.finish();
    else if (last) onClose();
    else setIndex((i) => i + 1);
  };

  return (
    <Modal title={speaker} hideTitle onEscape={onClose} size="md" className={styles.dialogModal}>
      <div className={styles.dialogRow}>
        <motion.span
          key={speaker}
          aria-hidden="true"
          initial={{ scale: 0.4, rotate: -15 }}
          animate={{ scale: 1, rotate: 0, y: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        >
          {portrait ? (
            <LivePortrait portrait={portrait} talking={!typing.done} npc={!isPlayer} />
          ) : isPlayer ? (
            <CharacterAvatar character={player} />
          ) : npcs?.[speaker] ? (
            <CharacterAvatar character={npcs[speaker]!} className={styles.avatarNpc} />
          ) : (
            <span className={styles.avatar}>{initial}</span>
          )}
        </motion.span>
        <div className={styles.dialogBody}>
          <p className={styles.speaker}>{isPlayer ? `${speaker} (${ui.dialog.you})` : speaker}</p>
          <AnimatePresence mode="wait">
            <motion.p
              key={index}
              className={styles.dialogText}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.1 } }}
              aria-hidden="true"
            >
              {typing.shown}
              {!typing.done && <span className={styles.caret}>▍</span>}
            </motion.p>
          </AnimatePresence>
          <p className="visually-hidden" aria-live="polite">
            {line.text}
          </p>
        </div>
      </div>
      <div className={styles.actions}>
        <span className={styles.dots} aria-hidden="true">
          {dialog.lines.map((_, i) => (
            <span key={i} className={i === index ? styles.dotActive : styles.dot} />
          ))}
        </span>
        {canSpeak && (
          <Button
            variant="ghost"
            aria-pressed={voiceOn}
            aria-label={voiceOn ? ui.dialog.voiceOff : ui.dialog.voiceOn}
            title={voiceOn ? ui.dialog.voiceOff : ui.dialog.voiceOn}
            onClick={() => updateSettings({ voice: !voiceOn })}
          >
            <span aria-hidden="true">{voiceOn ? '🔊' : '🔇'}</span>
          </Button>
        )}
        <Button onClick={advance} autoFocusTarget>
          {last && typing.done ? ui.dialog.finish : ui.dialog.next}
        </Button>
      </div>
    </Modal>
  );
}
