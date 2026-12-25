import type { AudioSettings } from '../game/audio/audioTypes';
import type { ActivityBest, DefenseField, FieldScore, ReviewCard } from './activity';

// ---------- Personaj ----------
export type CharacterId = 'bek' | 'guli' | 'aziz' | 'malika';
export type Direction = 'down' | 'up' | 'left' | 'right';

/** Faqat ko‘rinish. Mexanikaga ta’sir qiluvchi maydon (tezlik, bonus) bu yerda bo‘lmasligi shart. */
export interface CharacterLook {
  skin: number;
  skinShade: number;
  hair: number;
  hairStyle: 'short' | 'braid' | 'bun';
  top: number;
  topInner?: number;
  bottom: number;
  shoes: number;
  accent: 'lanyard' | 'pocket' | 'none';
}

export interface Character {
  id: CharacterId;
  name: string;
  role: string;
  shortDescription: string;
  traits: string[];
  quote: string;
  /** Katta illyustratsiya (UI) */
  art: string;
  /** UI aksent rangi (CSS) */
  accent: string;
  /** Rasm kengligiga nisbatan yuz markazi (0–1) — avatar kesish uchun */
  faceX: number;
  /** Bosh tepasidagi bo‘sh joy, rasm balandligining foizi — avatar yuzni kesib qo‘ymasin */
  headTop?: number;
  /** Yurish sikli: gorizontal sprite varag‘i (8 kadr, o‘ngga qarab) */
  walkSheet: string;
  /** Vektor zaxira ko‘rinish (rasm yuklanmasa) */
  look: CharacterLook;
}

// ---------- Xona ----------
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Point {
  x: number;
  y: number;
}

export type DecorKind =
  | 'desk'
  | 'table'
  | 'plant'
  | 'cabinet'
  | 'window'
  | 'rug'
  | 'wallArt'
  | 'counter'
  | 'chair'
  | 'clock'
  | 'shelf'
  | 'cooler'
  | 'lamp'
  | 'kitchen'
  | 'fridge'
  | 'bistro'
  | 'sofa'
  | 'monstera'
  | 'pendant'
  | 'slats'
  | 'tv'
  | 'balloons'
  | 'meetingTable'
  | 'glassWall'
  | 'brick'
  | 'panelWall'
  | 'mossWall'
  | 'floatingShelf'
  | 'corkBoard'
  | 'serverRack'
  | 'bookcase'
  | 'archiveShelf'
  | 'floorLamp'
  | 'armchair'
  | 'coffeeTable'
  | 'planter'
  | 'turnstile'
  | 'olive'
  | 'benchRow'
  | 'suitcase'
  | 'curtains'
  | 'sideboard'
  | 'coatRack'
  | 'bin'
  | 'sconce';

/** Stol tuzilishi (`desk` va `table`): xonalar bir-biridan shakli bilan ham farq qiladi */
export type DeskStyle = 'frame' | 'pedestal' | 'executive' | 'panel' | 'bench' | 'trestle' | 'home';

export interface DecorItem {
  kind: DecorKind;
  rect: Rect;
  solid?: boolean;
  /** Faqat `desk` va `table` uchun (standart: 'frame') */
  style?: DeskStyle;
}

export interface RoomTheme {
  wall: number;
  wallTrim: number;
  floor: number;
  floorLine: number;
  window: number;
  night?: boolean;
  /** Pol materiali (standart: yog‘och) */
  floorStyle?: 'oak' | 'walnut' | 'stone' | 'carpet' | 'terrazzo' | 'raised';
  /** Gilam plitkalari rangi (CSS), faqat floorStyle: 'carpet' uchun */
  carpetColor?: string;
  /** Kichik gilam uslubi (standart: atlas naqshi) */
  rug?: 'ikat' | 'stripe' | 'round';
  /** Stol yuzasi */
  desk?: 'oak' | 'walnut' | 'white' | 'black';
  /** Devor rangi (CSS) */
  wallColor?: string;
  /** Aksent rangi: shift chizig‘i, logotip */
  accent?: number;
  /** Pastki panel rangi; null — panelsiz zamonaviy devor */
  wainscot?: number | null;
  /** Shu xonadagi kompyuter ko‘rinishi */
  computer?: 'monitor' | 'laptop' | 'allInOne';
  /** Muhit yorug‘ligi kuchi (aks ettirishlar) */
  envIntensity?: number;
}

/** Yon devordagi bezak: `z` — orqa devordan markazgacha masofa (m), `width` — kengligi (m) */
export interface SideFeature {
  side: 'left' | 'right';
  kind: 'window' | 'slats' | 'shelves' | 'corkBoard' | 'panels' | 'brick' | 'glass' | 'art' | 'lightBars';
  z: number;
  width: number;
}

export interface RoomDefinition {
  id: string;
  /** Shift ostidagi peshtaxtaga yoziladigan xona nomi */
  sign?: string;
  sides?: SideFeature[];
  theme: RoomTheme;
  wallHeight: number;
  walkable: Rect;
  decor: DecorItem[];
  spawn: Point;
}

// ---------- Shart va effekt ----------
export type Flag = string;

/** all — hammasi bor, any — kamida bittasi bor, none — hech biri yo‘q. Bo‘sh shart doim rost. */
export interface Condition {
  all?: Flag[];
  any?: Flag[];
  none?: Flag[];
}

export type Effect = { type: 'setFlag'; flag: Flag } | { type: 'findClue'; clueId: string };

// ---------- Interaktiv obyekt ----------
export type HotspotKind = 'computer' | 'phone' | 'device' | 'npc' | 'poster' | 'note' | 'door' | 'box' | 'coffee' | 'qr' | 'printer';
export type HotspotVisualState = 'idle' | 'disabled' | 'done' | 'hidden';
export type SimAppId = 'email' | 'workstation' | 'phone' | 'itPortal' | 'social' | 'inspect';

export type InteractionAction =
  | { type: 'dialog'; dialogId: string }
  | { type: 'openSim'; app: SimAppId; /** Faqat `inspect`: qaysi dalil */ view?: string }
  | { type: 'decision'; decisionId: string };

/** Hamkasb kiyimi: ranglar #rrggbb, ko‘rsatilmagan qism asl rangida qoladi */
export interface Outfit {
  top?: string;
  /** Pidjak ostidagi ko‘ylak yoki galstuk */
  inner?: string;
  bottom?: string;
  hair?: string;
  /** Ko‘zoynak gardishi rangi */
  glasses?: string;
  /** Ko‘krak nishoni rangi */
  badge?: string;
  apron?: string;
  /** Yorug‘lik qaytaruvchi yo‘llar (usta kiyimi) */
  hiVis?: boolean;
}

export interface NpcLook {
  name: string;
  look: CharacterLook;
  /** Illyustratsiya (bo‘lsa, vektor ko‘rinish o‘rniga ishlatiladi) */
  art?: string;
  /** Avatar uchun yuz markazi (0–1) */
  faceX?: number;
  /** Dialogni ovozli o‘qishda ovoz turi */
  voice?: 'male' | 'female';
  /** Asosiy rasm va kiyim — castHotspots() ism bo‘yicha to‘ldiradi */
  base?: CharacterId;
  outfit?: Outfit;
  /** Yolg‘iz qolganda ikki tomonga yuradigan masofa, px */
  pace?: number;
}

export interface InteractiveObject {
  id: string;
  kind: HotspotKind;
  label: string;
  ariaLabel: string;
  /** Bosiladigan maydon (mantiqiy koordinata 960×540). */
  bounds: Rect;
  /** Personaj turadigan nuqta. */
  interactPoint: Point;
  npc?: NpcLook;
  visibleWhen?: Condition;
  enabledWhen?: Condition;
  disabledHint?: string;
  doneWhen?: Condition;
  action: InteractionAction;
  actionWhenDone?: InteractionAction;
}

// ---------- Dialog ----------
export interface DialogLine {
  /** 'player' yoki NPC ismi */
  speaker: string;
  text: string;
}

export interface Dialog {
  id: string;
  lines: DialogLine[];
  effectsOnEnd?: Effect[];
  /** Dialog tugagach ochiladigan qaror */
  thenDecisionId?: string;
  /** Dialog tugagach ochiladigan dalillar oynasi (`sim.inspect` kaliti) */
  thenView?: string;
}

// ---------- Belgi ----------
export interface Clue {
  id: string;
  label: string;
  explanation: string;
  points: number;
}

// ---------- Tanlov va qaror ----------
export type ChoiceOutcome = 'safe' | 'risky' | 'critical';

export interface Choice {
  id: string;
  label: string;
  /** Simulyatsiya tugmalari uchun qisqa matn */
  shortLabel?: string;
  outcome: ChoiceOutcome;
  feedbackTitle: string;
  feedback: string;
  /** Birinchi urinishdagi xavfsiz tanlov uchun ball */
  points: number;
  effects?: Effect[];
  /** critical uchun majburiy */
  consequenceId?: string;
}

export interface Decision {
  id: string;
  prompt: string;
  context?: string;
  choices: Choice[];
  /** default: true — to‘g‘ri javob doim bir joyda turmasin */
  shuffle?: boolean;
}

export interface Consequence {
  id: string;
  title: string;
  steps: { icon: string; text: string }[];
  prevention: string;
}

// ---------- Simulyatsiya kontenti (faqat ma’lumot; hech narsa bajarilmaydi) ----------
export type SimTextPart =
  | { type: 'text'; text: string; clueId?: string }
  /** <a> emas! Faqat o‘yin ichidagi tugma. */
  | { type: 'link'; text: string; realUrl: string; clueId?: string; choiceId?: string };

export interface SimEmail {
  id: string;
  fromName: string;
  fromAddress: string;
  subject: string;
  greeting: string;
  time: string;
  body: SimTextPart[][];
  signature: string;
  attachment?: { fileName: string; clueId?: string };
  clues?: { from?: string; subject?: string; greeting?: string };
  decisionId?: string;
  /** Qarordan keyingi xabar (standart: «xavfsizlik jamoasiga yuborildi») */
  doneText?: string;
  /** Pochta asboblar panelidagi tanlovlar (decision choice id’lari) */
  toolbarChoiceIds?: string[];
}

export interface SimFile {
  id: string;
  displayName: string;
  realName: string;
  typeLabel: string;
  displayTypeLabel: string;
  size: string;
  nameClueId?: string;
  typeClueId?: string;
}

export interface SimMessenger {
  contact: string;
  contactNote: string;
  contactClueId?: string;
  messages: SimTextPart[][];
  file: SimFile;
  decisionId: string;
}

export interface SimPhone {
  mfa: {
    decisionId: string;
    title: string;
    titleClueId?: string;
    app: string;
    location: string;
    locationClueId?: string;
    device: string;
    choiceIds: string[];
  };
  call: {
    decisionId: string;
    caller: string;
    callerNumber: string;
    lines: SimTextPart[];
    choiceIds: string[];
  };
  doneText: string;
}

export interface ReportField {
  id: string;
  label: string;
  kind: 'checkbox' | 'radio';
  options: { id: string; label: string; correct: boolean }[];
  errorHint: string;
}

export interface SimItPortal {
  report: {
    decisionId: string;
    correctChoiceId: string;
    wrongChoiceId: string;
    fields: ReportField[];
  };
  password: {
    decisionId: string;
    intro: string;
  };
}

/** Ijtimoiy tarmoq simulyatsiyasidagi suratning bitta obyekti (foizlarda joylashuv) */
export interface SimPhotoItem {
  id: string;
  icon: string;
  label: string;
  /** Surat kengligi/balandligiga nisbatan markaz, 0–100 */
  x: number;
  y: number;
  clueId?: string;
}

/** Ijtimoiy tarmoq: hamkasbning posti → shubhali DM → o‘z profilingiz maxfiyligi (ketma-ket) */
export interface SimSocial {
  post: {
    decisionId: string;
    choiceIds: string[];
    author: string;
    handle: string;
    time: string;
    location: string;
    locationClueId?: string;
    photo: SimPhotoItem[];
    caption: SimTextPart[];
    likes: number;
  };
  dm: {
    decisionId: string;
    choiceIds: string[];
    from: string;
    handle: string;
    profileNote: string;
    profileClueId?: string;
    messages: SimTextPart[][];
  };
  privacy: {
    decisionId: string;
    choiceIds: string[];
    intro: string;
    fields: { label: string; value: string; clueId?: string }[];
  };
  doneText: string;
}

/** Dalildagi matn bo‘lagi; `clueId` bo‘lsa — xavf belgisi */
export interface InspectText {
  text: string;
  clueId?: string;
}

export type InspectBlock =
  { kind: 'alert' | 'note' | 'chat'; heading?: string; lines: InspectText[][] } | { kind: 'table'; heading?: string; head: string[]; rows: InspectText[][] };

/** Ko‘zdan kechiriladigan dalil: oddiy tafsilotlar orasida xavf belgilari yashiringan */
export interface SimInspectView {
  title: string;
  icon: string;
  blocks: InspectBlock[];
  decisionId: string;
  doneText: string;
}

export interface SimContent {
  inspect?: Record<string, SimInspectView>;
  emails?: SimEmail[];
  messenger?: SimMessenger;
  extraFiles?: SimFile[];
  phone?: SimPhone;
  itPortal?: SimItPortal;
  social?: SimSocial;
}

// ---------- Missiya ----------
export type MissionId =
  | 'm1-phishing'
  | 'm2-suspicious-file'
  | 'm3-mfa-incident'
  | 'm4-coffee-break'
  | 'm5-social-media'
  | 'm6-ceo-fraud'
  | 'm7-ransomware'
  | 'm8-remote-cafe'
  | 'm9-messenger-vote'
  | 'm10-open-link'
  | 'm11-stranger'
  | 'm12-bank-call'
  | 'm13-ai-helper'
  | 'm14-lost-phone';
export type MissionTopic = 'phishing' | 'malware' | 'mfa' | 'password' | 'incident' | 'physical' | 'privacy';

export interface Objective {
  id: string;
  label: string;
  optional?: boolean;
  completeWhen: Condition;
}

export interface Mission {
  id: MissionId;
  order: number;
  title: string;
  /** Qisqa jozibador shior */
  subtitle: string;
  topicLabel: string;
  /** 0 — oson, 1 — o‘rta, 2 — qiyin */
  difficulty: 0 | 1 | 2;
  minutes: number;
  /** «Bilasizmi?» faktlari (brifing va yuklanish ekrani) */
  facts: string[];
  topics: MissionTopic[];
  icon: string;
  briefing: string[];
  room: RoomDefinition;
  objectives: Objective[];
  hotspots: InteractiveObject[];
  dialogs: Record<string, Dialog>;
  decisions: Record<string, Decision>;
  clues: Record<string, Clue>;
  consequences: Record<string, Consequence>;
  sim: SimContent;
  completeWhen: Condition;
  lessons: string[];
  unlocks: MissionId[];
}

// ---------- Runtime holat (saqlanmaydi) ----------
export type MissionPhase = 'loading' | 'exploring' | 'interacting' | 'deciding' | 'feedback' | 'consequence' | 'paused' | 'completed' | 'failed';

export type OverlayRef =
  { type: 'dialog'; dialogId: string } | { type: 'sim'; app: SimAppId; view?: string } | { type: 'decision'; decisionId: string; returnTo: OverlayRef | null };

export interface DecisionLogEntry {
  decisionId: string;
  firstChoiceId: string;
  firstOutcome: ChoiceOutcome;
  finalChoiceId: string;
  attempts: number;
}

export interface MissionRuntimeState {
  missionId: MissionId;
  phase: MissionPhase;
  resumeTo: MissionPhase | null;
  activeOverlay: OverlayRef | null;
  flags: Flag[];
  cluesFound: string[];
  decisionLog: Record<string, DecisionLogEntry>;
  pendingFeedback: { decisionId: string; choiceId: string; returnPhase: MissionPhase } | null;
  score: number;
}

// ---------- Natija ----------
export type Stars = 0 | 1 | 2 | 3;

export interface MissionResult {
  missionId: MissionId;
  outcome: 'passed' | 'failed';
  score: number;
  maxScore: number;
  stars: Stars;
  cluesFound: string[];
  decisions: DecisionLogEntry[];
  finishedAt: string;
}

// ---------- Lokal progress ----------
export type MissionStatus = 'locked' | 'available' | 'completed';

export interface MissionProgress {
  status: MissionStatus;
  attempts: number;
  bestScore: number;
  bestStars: Stars;
  lastResult?: MissionResult;
}

export interface Settings {
  textScale: 1 | 1.25 | 1.5;
  reducedMotion: 'system' | 'on' | 'off';
  highContrast: boolean;
  listMode: boolean;
  sound: boolean;
  /** Dialoglarni ovozli o‘qish (eski progressda bo‘lmasligi mumkin — standart: yoqilgan) */
  voice?: boolean;
  /** O‘yindagi fon musiqasi va qadam tovushlari (standart: yoqilgan) */
  music?: boolean;
  /** Missiyani to‘liq ekranda boshlash (standart: yoqilgan) */
  fullscreen?: boolean;
  /** Birinchi o‘yin qo‘llanmasi ko‘rsatilgan */
  guideSeen?: boolean;
  /** Ovoz balandliklari. Bo‘lmasa — eski `sound`/`music` belgilaridan hisoblanadi (resolveAudioSettings). */
  audio?: AudioSettings;
}

export interface LocalProgress {
  /** Shu progress egasi (kirgan foydalanuvchi); mehmonda yo‘q */
  ownerId?: string;
  version: 1;
  selectedCharacter: CharacterId | null;
  missions: Record<MissionId, MissionProgress>;
  settings: Settings;
  /** «Bilim sinovi» dagi eng yaxshi ball */
  quizBest?: number;
  /** Har bir sinovdagi eng yaxshi ball: sinov id → ball */
  quizBests?: Record<string, number>;
  /** Mashq markazi: `tur:id` → eng yaxshi natija */
  activities?: Record<string, ActivityBest>;
  /** Kunlik mashq bajarilgan kunlar (YYYY-MM-DD) — seriya shundan hisoblanadi */
  dailyDays?: string[];
  /** Xatolar daftari: savol id → qachon qaytadi */
  review?: Record<string, ReviewCard>;
  /** Olingan muhrlar (yutuq id’lari) */
  seals?: string[];
  /** Sohalar bo‘yicha to‘g‘ri qarorlar */
  mastery?: Partial<Record<DefenseField, FieldScore>>;
  updatedAt: string;
}

export type AppScreen =
  | 'title'
  | 'characterSelect'
  | 'map'
  | 'briefing'
  | 'playing'
  | 'result'
  | 'settings'
  | 'auth'
  | 'profile'
  | 'quiz'
  | 'shooting'
  | 'leaderboard'
  | 'organization'
  | 'groups'
  | 'hub'
  | 'soc'
  | 'cases'
  | 'lab'
  | 'daily'
  | 'achievements';
