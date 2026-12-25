/**
 * Fon musiqasi: kichik «bastakor». Har bir takt sof funksiya bilan tuziladi (composeBar),
 * keyin Web Audio cholg‘ulari bilan chalinadi. Audio fayl kerak emas, kuy esa har aylanishda o‘zgaradi.
 */
import type { MusicId } from './audioTypes';

type Instrument = 'pad' | 'bass' | 'keys' | 'pluck' | 'bell' | 'dum' | 'tak' | 'shaker';

export interface MusicEvent {
  i: Instrument;
  /** MIDI nota (zarblilar uchun 0) */
  midi: number;
  /** Takt boshidan, zarbda */
  beat: number;
  /** Davomiyligi, zarbda */
  dur: number;
  /** 0–1 */
  vel: number;
  /** −1 chap … 1 o‘ng */
  pan: number;
}

/** [bas, akkord notalari] */
type Chord = [number, number[]];

interface Track {
  bpm: number;
  /** To‘rt taktli qismlar: A — tanish, B — javob */
  a: Chord[];
  b: Chord[];
  /** Kuy uchun tovushqator (yarim tonlarda, 0 = C) */
  scale: number[];
  lead: 'keys' | 'bell' | 'pluck' | null;
  /** Kuy markazi */
  center: number;
  arp: 'keys' | 'pluck' | 'pulse' | null;
  /** 16 bo‘lakli zarb naqshi: D — dum, T — tak, s — shaker, . — jim */
  beat: string | null;
  swing: number;
  lowpass: number;
  /** Treklar bir xil balandlikda eshitilsin */
  level: number;
}

const C_MAJOR = [0, 2, 4, 7, 9];
const TRACKS: Record<MusicId, Track> = {
  // Menyu: yorug‘ va samimiy, doira zarbi bilan
  menu: {
    bpm: 84,
    a: [
      [36, [60, 64, 67, 71]],
      [33, [57, 60, 64, 67]],
      [29, [57, 60, 64, 65]],
      [31, [55, 59, 62, 64]],
    ],
    b: [
      [28, [55, 59, 62, 64]],
      [33, [57, 60, 64, 67]],
      [38, [57, 60, 62, 65]],
      [31, [55, 60, 62, 65]],
    ],
    scale: C_MAJOR,
    lead: 'keys',
    center: 76,
    arp: 'pluck',
    beat: 'D.s.T.s.D.sDT.s.',
    swing: 0.04,
    lowpass: 5200,
    level: 1,
  },
  // Kunduzgi missiya: diqqatni jamlaydigan, yengil harakatli
  gameplay: {
    bpm: 96,
    a: [
      [33, [57, 60, 64, 67]],
      [29, [57, 60, 64, 65]],
      [36, [55, 60, 64, 67]],
      [31, [55, 59, 62, 67]],
    ],
    b: [
      [38, [57, 60, 62, 65]],
      [28, [55, 59, 62, 64]],
      [29, [57, 60, 64, 65]],
      [31, [55, 59, 62, 65]],
    ],
    scale: C_MAJOR,
    lead: 'pluck',
    center: 74,
    arp: 'keys',
    beat: 'D.s.s.T.s.D.s.T.',
    swing: 0,
    lowpass: 4200,
    level: 0.82,
  },
  // Tungi ofis: siyrak va sirli
  night: {
    bpm: 66,
    a: [
      [38, [57, 60, 64, 65]],
      [34, [57, 58, 62, 65]],
      [31, [55, 58, 62, 65]],
      [33, [55, 57, 62, 64]],
    ],
    b: [
      [29, [57, 60, 65, 67]],
      [36, [55, 60, 64, 67]],
      [34, [57, 58, 62, 65]],
      [33, [57, 60, 64, 67]],
    ],
    scale: [2, 5, 7, 9, 0],
    lead: 'bell',
    center: 77,
    arp: null,
    beat: null,
    swing: 0,
    lowpass: 2600,
    level: 1.05,
  },
  // Server xonasi: vaqt tig‘iz, past pulsatsiya
  tense: {
    bpm: 104,
    a: [
      [36, [55, 60, 63]],
      [36, [55, 60, 62]],
      [32, [56, 60, 63]],
      [31, [55, 58, 62]],
    ],
    b: [
      [29, [56, 60, 65]],
      [36, [55, 60, 63]],
      [37, [56, 61, 65]],
      [31, [55, 59, 62]],
    ],
    scale: [0, 3, 5, 7, 10],
    lead: 'bell',
    center: 72,
    arp: 'pulse',
    beat: 'D...s..sD...T..s',
    swing: 0,
    lowpass: 2400,
    level: 0.95,
  },
  // Kafe va dam olish xonasi: yengil jaz
  cafe: {
    bpm: 92,
    a: [
      [29, [57, 60, 64, 67]],
      [38, [57, 60, 64, 65]],
      [31, [58, 62, 65, 69]],
      [36, [58, 62, 64, 67]],
    ],
    b: [
      [33, [55, 60, 64, 67]],
      [38, [54, 60, 64, 69]],
      [31, [58, 62, 65, 67]],
      [36, [58, 62, 64, 69]],
    ],
    scale: [5, 7, 9, 0, 2],
    lead: 'keys',
    center: 77,
    arp: null,
    beat: 's.s.T.s.s.s.T.sT',
    swing: 0.16,
    lowpass: 4600,
    level: 0.95,
  },
  // Uy: iliq va osoyishta
  home: {
    bpm: 70,
    a: [
      [31, [59, 62, 66, 67]],
      [28, [59, 62, 64, 67]],
      [36, [59, 60, 64, 67]],
      [38, [57, 59, 62, 66]],
    ],
    b: [
      [33, [57, 60, 64, 67]],
      [38, [57, 60, 62, 66]],
      [35, [57, 59, 62, 66]],
      [28, [59, 62, 64, 67]],
    ],
    scale: [7, 9, 11, 2, 4],
    lead: 'keys',
    center: 74,
    arp: 'pluck',
    beat: null,
    swing: 0.05,
    lowpass: 3200,
    level: 1.05,
  },
  // Vokzal: yo‘l kayfiyati, olg‘a undovchi
  travel: {
    bpm: 108,
    a: [
      [38, [57, 62, 66, 69]],
      [33, [57, 61, 64, 69]],
      [35, [57, 59, 62, 66]],
      [31, [55, 59, 62, 66]],
    ],
    b: [
      [28, [55, 59, 62, 64]],
      [31, [55, 59, 62, 67]],
      [38, [57, 62, 66, 69]],
      [33, [57, 61, 64, 67]],
    ],
    scale: [2, 4, 6, 9, 11],
    lead: 'pluck',
    center: 76,
    arp: 'keys',
    beat: 'D.s.T.sDs.D.T.s.',
    swing: 0,
    lowpass: 4800,
    level: 0.85,
  },
};

export const BEATS_PER_BAR = 4;
/** Bir aylanish: kirish → arpedjio → B qism va kuy → A qism va kuy → sokin nafas */
export const BARS_PER_CYCLE = 20;
export const barSeconds = (id: MusicId): number => (BEATS_PER_BAR * 60) / TRACKS[id].bpm;

function rng(seed: number) {
  let s = (seed * 48271 + 11) % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Kuy ritmlari: [zarb, davomiylik] */
const RHYTHMS: [number, number][][] = [
  [
    [0, 1.5],
    [1.5, 0.5],
    [2, 2],
  ],
  [
    [0.5, 0.5],
    [1, 1],
    [2.5, 1.5],
  ],
  [
    [0, 1],
    [1, 0.5],
    [1.5, 1],
    [3, 1],
  ],
  [
    [0, 0.5],
    [1, 0.5],
    [2, 1.5],
  ],
];

const inScale = (midi: number, scale: number[]) => scale.includes(((midi % 12) + 12) % 12);
function nearest(target: number, ok: (midi: number) => boolean): number {
  for (let d = 0; d < 12; d++) {
    if (ok(target + d)) return target + d;
    if (ok(target - d)) return target - d;
  }
  return target;
}

/** To‘rt taktli jumla: savol — javob — savol (yangi akkordda) — xulosa. Zarbda akkord notasi, orada tovushqator. */
function melody(t: Track, chord: Chord, phraseBar: number, seed: number): MusicEvent[] {
  if (phraseBar === 3) {
    const midi = nearest(t.center - 2, (m) => chord[1].some((c) => (c - m) % 12 === 0));
    return [{ i: t.lead!, midi, beat: 0, dur: 3, vel: 0.6, pan: 0.12 }];
  }
  const motif = rng(seed + (phraseBar === 1 ? 7 : 0));
  const rhythm = RHYTHMS[Math.floor(motif() * RHYTHMS.length)]!;
  let at = t.center;
  return rhythm.map(([beat, dur], k) => {
    at += Math.round((motif() - 0.5) * 7);
    at = Math.min(t.center + 7, Math.max(t.center - 7, at));
    const strong = k === 0 || beat === 2;
    const midi = nearest(at, (m) => (strong ? chord[1].some((c) => (c - m) % 12 === 0) : inScale(m, t.scale)));
    return { i: t.lead!, midi, beat, dur, vel: strong ? 0.66 : 0.5, pan: 0.12 };
  });
}

/** n-takt tarkibi. Sof va takrorlanuvchan: bir xil n — bir xil takt. */
export function composeBar(id: MusicId, n: number): MusicEvent[] {
  const t = TRACKS[id];
  const bar = n % BARS_PER_CYCLE;
  const cycle = Math.floor(n / BARS_PER_CYCLE);
  const section = Math.floor(bar / 4);
  const inPhrase = bar % 4;
  const chord = (section === 2 ? t.b : t.a)[inPhrase]!;
  const [bass, notes] = chord;
  const human = rng(n * 31 + 5);
  const out: MusicEvent[] = [];

  notes.forEach((midi, k) => out.push({ i: 'pad', midi, beat: 0, dur: 4.4, vel: 0.5, pan: (k / Math.max(1, notes.length - 1) - 0.5) * 1.2 }));
  out.push({ i: 'bass', midi: bass, beat: 0, dur: 2.4, vel: 0.75, pan: 0 });
  if (section > 0 && section < 4) out.push({ i: 'bass', midi: bass + (inPhrase % 2 ? 7 : 12), beat: 2.5, dur: 1.3, vel: 0.5, pan: 0 });

  if (section > 0 && section < 4) {
    if (t.arp === 'pulse') {
      for (let k = 0; k < 8; k++) out.push({ i: 'pluck', midi: bass + 24 + (k === 6 ? 7 : 0), beat: k * 0.5, dur: 0.4, vel: k % 4 === 0 ? 0.55 : 0.34, pan: k % 2 ? 0.3 : -0.3 });
    } else if (t.arp) {
      const order = [0, 2, 1, 3, 2, 1, 3, 2];
      for (let k = 0; k < 8; k++) {
        if (human() < 0.18 && k > 0) continue;
        out.push({ i: t.arp, midi: notes[order[k]! % notes.length]! + 12, beat: k * 0.5, dur: 0.9, vel: 0.24 + human() * 0.12, pan: k % 2 ? 0.45 : -0.45 });
      }
    } else if (t.beat) {
      // Jaz uslubi: ikkinchi va to‘rtinchi zarb atrofida akkord
      for (const beat of [1, 2.5]) notes.forEach((midi) => out.push({ i: 'keys', midi, beat, dur: 0.7, vel: 0.24, pan: -0.25 }));
    }
  }

  // Kuy jumlasi navbatma-navbat keladi, orada musiqa nafas oladi
  if (t.lead && (section === 2 || section === 3)) out.push(...melody(t, chord, inPhrase, cycle * 13 + section * 3 + 1));
  if (section === 4 && inPhrase === 1 && t.lead) out.push({ i: 'bell', midi: nearest(t.center + 7, (m) => notes.some((c) => (c - m) % 12 === 0)), beat: 0, dur: 4, vel: 0.35, pan: -0.3 });

  if (t.beat && section > 0 && section < 4) {
    [...t.beat].forEach((ch, k) => {
      if (ch === '.') return;
      const i: Instrument = ch === 'D' ? 'dum' : ch === 'T' ? 'tak' : 'shaker';
      out.push({ i, midi: 0, beat: k * 0.25, dur: 0.25, vel: (i === 'shaker' ? 0.3 : 0.5) + human() * 0.12, pan: i === 'shaker' ? 0.35 : i === 'tak' ? -0.2 : 0 });
    });
  }

  // Yengil «odamcha» notekislik va sving
  return out.map((e) => {
    const offbeat = e.beat % 1 === 0.5;
    return { ...e, beat: e.beat + (offbeat ? t.swing : 0) + (e.beat > 0 && e.midi > 0 ? human() * 0.015 : 0) };
  });
}

// ---------- Cholg‘ular ----------

export interface Rig {
  input: AudioNode;
  reverb: AudioNode;
  dispose(): void;
}

const impulses = new WeakMap<BaseAudioContext, AudioBuffer>();
function impulse(c: BaseAudioContext): AudioBuffer {
  let b = impulses.get(c);
  if (!b) {
    const length = Math.ceil(c.sampleRate * 2.4);
    b = c.createBuffer(2, length, c.sampleRate);
    for (const ch of [0, 1]) {
      const data = b.getChannelData(ch);
      const r = rng(ch + 3);
      let smooth = 0;
      for (let i = 0; i < length; i++) {
        // Aks sado dumi sekin so‘nadi va yumshoqlashadi
        const k = i / length;
        smooth += (r() * 2 - 1 - smooth) * (0.75 - k * 0.55);
        data[i] = smooth * Math.pow(1 - k, 3.2);
      }
    }
    impulses.set(c, b);
  }
  return b;
}

/** Umumiy balandlik: cho‘qqilar 1 dan past qoladi (docs/AUDIO.md) */
const OUTPUT = 1.9;

/** Umumiy zanjir: yumshatuvchi filtr va xona aks sadosi */
export function createRig(id: MusicId, c: BaseAudioContext, dest: AudioNode): Rig {
  const out = c.createGain();
  out.gain.value = TRACKS[id].level * OUTPUT;
  out.connect(dest);
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = TRACKS[id].lowpass;
  filter.connect(out);
  const reverb = c.createConvolver();
  reverb.buffer = impulse(c);
  const wet = c.createGain();
  wet.gain.value = 0.34;
  reverb.connect(wet).connect(out);
  return { input: filter, reverb, dispose: () => out.disconnect() };
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

function voice(c: BaseAudioContext, rig: Rig, pan: number, send: number): GainNode {
  const env = c.createGain();
  env.gain.value = 0;
  let tail: AudioNode = env;
  // Eski Safari’da StereoPanner yo‘q — markazda chalinadi
  if (typeof c.createStereoPanner === 'function') {
    const p = c.createStereoPanner();
    p.pan.value = pan;
    tail = env.connect(p);
  }
  tail.connect(rig.input);
  if (send > 0) {
    const s = c.createGain();
    s.gain.value = send;
    tail.connect(s).connect(rig.reverb);
  }
  return env;
}

function osc(c: BaseAudioContext, dest: AudioNode, type: OscillatorType, freq: number, at: number, end: number, detune = 0) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq * Math.pow(2, detune / 1200), at);
  o.connect(dest);
  o.start(at);
  o.stop(end);
  return o;
}

function pluckEnvelope(g: AudioParam, at: number, peak: number, attack: number, decay: number) {
  g.setValueAtTime(0.0001, at);
  g.exponentialRampToValueAtTime(peak, at + attack);
  g.exponentialRampToValueAtTime(0.0001, at + attack + decay);
}

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function hit(c: BaseAudioContext, dest: AudioNode, at: number, freq: number, q: number) {
  let b = noises.get(c);
  if (!b) {
    b = c.createBuffer(1, Math.ceil(c.sampleRate * 0.5), c.sampleRate);
    const data = b.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(c, b);
  }
  const src = c.createBufferSource();
  src.buffer = b;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  src.connect(f).connect(dest);
  src.start(at, Math.random() * 0.2);
  src.stop(at + 0.2);
}

function play(c: BaseAudioContext, rig: Rig, e: MusicEvent, at: number, dur: number): void {
  const f = hz(e.midi);
  switch (e.i) {
    case 'pad': {
      // Ikki biroz «ayrilgan» to‘lqin — torli guruhdek keng va iliq
      const env = voice(c, rig, e.pan, 0.5);
      const peak = 0.05 * e.vel;
      const end = at + dur;
      env.gain.setValueAtTime(0.0001, at);
      env.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.9, dur * 0.35));
      env.gain.setValueAtTime(peak, end - Math.min(0.8, dur * 0.3));
      env.gain.exponentialRampToValueAtTime(0.0001, end);
      const soft = c.createBiquadFilter();
      soft.type = 'lowpass';
      soft.frequency.value = 1100;
      soft.connect(env);
      osc(c, soft, 'sawtooth', f, at, end + 0.05, -6);
      osc(c, soft, 'sawtooth', f, at, end + 0.05, 7);
      osc(c, soft, 'triangle', f, at, end + 0.05);
      return;
    }
    case 'bass': {
      const env = voice(c, rig, 0, 0);
      pluckEnvelope(env.gain, at, 0.3 * e.vel, 0.02, dur);
      osc(c, env, 'sine', f, at, at + dur + 0.1);
      // Kichik karnaylarda ham bas eshitilsin
      const upper = c.createGain();
      upper.gain.value = 0.28;
      upper.connect(env);
      osc(c, upper, 'triangle', f * 2, at, at + dur + 0.1);
      return;
    }
    case 'keys':
    case 'bell': {
      // FM: modulyator so‘ngani sari tovush yumshaydi (elektr pianino / qo‘ng‘iroqcha)
      const bell = e.i === 'bell';
      const decay = bell ? Math.max(2.2, dur) : Math.max(0.9, dur * 1.1);
      const env = voice(c, rig, e.pan, bell ? 0.8 : 0.4);
      pluckEnvelope(env.gain, at, (bell ? 0.13 : 0.2) * e.vel, 0.008, decay);
      const carrier = osc(c, env, 'sine', f, at, at + decay + 0.1);
      const depth = c.createGain();
      depth.gain.setValueAtTime(f * (bell ? 1.6 : 0.9) * e.vel, at);
      depth.gain.exponentialRampToValueAtTime(0.5, at + (bell ? 0.9 : 0.35));
      depth.connect(carrier.frequency);
      osc(c, depth, 'sine', f * (bell ? 3.5 : 2), at, at + decay + 0.1);
      return;
    }
    case 'pluck': {
      const env = voice(c, rig, e.pan, 0.4);
      const decay = Math.max(0.35, dur * 1.1);
      pluckEnvelope(env.gain, at, 0.2 * e.vel, 0.005, decay);
      const tone = c.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.setValueAtTime(Math.min(6000, f * 7), at);
      tone.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.4), at + decay * 0.6);
      tone.connect(env);
      osc(c, tone, 'triangle', f, at, at + decay + 0.1);
      osc(c, tone, 'sawtooth', f, at, at + decay + 0.1, 4);
      return;
    }
    case 'dum': {
      const env = voice(c, rig, 0, 0.12);
      pluckEnvelope(env.gain, at, 0.3 * e.vel, 0.004, 0.26);
      const o = osc(c, env, 'sine', 118, at, at + 0.35);
      o.frequency.exponentialRampToValueAtTime(58, at + 0.12);
      return;
    }
    case 'tak': {
      const env = voice(c, rig, e.pan, 0.25);
      pluckEnvelope(env.gain, at, 0.17 * e.vel, 0.002, 0.09);
      hit(c, env, at, 1900, 2.2);
      return;
    }
    case 'shaker': {
      const env = voice(c, rig, e.pan, 0.05);
      pluckEnvelope(env.gain, at, 0.07 * e.vel, 0.012, 0.06);
      hit(c, env, at, 7000, 0.9);
      return;
    }
  }
}

export function playBar(id: MusicId, n: number, c: BaseAudioContext, rig: Rig, at: number): void {
  const beat = barSeconds(id) / BEATS_PER_BAR;
  for (const e of composeBar(id, n)) play(c, rig, e, at + e.beat * beat, e.dur * beat);
}
