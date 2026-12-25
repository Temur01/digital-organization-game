import type { DefenseField } from '../../types/activity';
import type { AppScreen } from '../../types/models';

/** Mashq markazi va uning umumiy matnlari */
export const training = {
  title: 'Mashq markazi',
  lead: 'Qalqoningiz sakkiz bo‘lakdan iborat. Har bir to‘g‘ri qaror o‘z bo‘lagini mustahkamlaydi.',
  back: 'Mashq markazi',
  toMap: 'Ofis xaritasi',
  toTitle: 'Bosh menyu',
  stars: (n: number) => `${n} / 3 yulduz`,
  best: (score: number, max: number) => `Rekord: ${score} / ${max}`,
  notPlayed: 'Hali o‘ynalmagan',
  shield: {
    heading: 'Sizning qalqoningiz',
    label: (pct: number) => `Qalqon ${pct}% mustahkam`,
    strength: 'mustahkam',
    empty: 'Qalqon hali bo‘sh. Istalgan mashqdan boshlang — birinchi bo‘lak shu zahoti yorishadi.',
    field: (name: string, pct: number) => `${name}: ${pct}%`,
    fields: 'Himoya sohalari',
    weak: (name: string) => `Hozir eng zaif joy: ${name.toLowerCase()}. Shuni mashq qiling:`,
    strong: 'Sakkizala soha ham mustahkam. Kunlik mashq uni shunday saqlaydi.',
  },
  daily: {
    title: 'Kunlik mashq',
    text: 'Besh savol, uch daqiqa. Oldin xato qilganlaringiz birinchi keladi.',
    done: 'Bugungi mashq bajarildi. Yangi savollar ertaga.',
    start: 'Bugungi mashqni boshlash',
    open: 'Natijani ko‘rish',
    streak: (n: number) => (n > 0 ? `${n} kun ketma-ket` : 'Seriyani bugun boshlang'),
    due: (n: number) => `${n} ta savol takrorlashni kutyapti`,
  },
  modesHeading: 'Mashqlar',
  open: 'Ochish',
  progress: (done: number, total: number) => `${done} / ${total} bajarildi`,
} as const;

export interface TrainingMode {
  screen: Extract<AppScreen, 'soc' | 'cases' | 'lab' | 'shooting' | 'quiz' | 'achievements'>;
  title: string;
  text: string;
  length: string;
  /** Natijalar `tur:id` kalitida saqlanadi — bajarilganlar shundan sanaladi */
  track?: { kind: 'soc' | 'case' | 'lab'; total: number };
}

export const MODES: TrainingMode[] = [
  {
    screen: 'soc',
    title: 'Navbatchi smena',
    text: 'Siz navbatchi tahlilchisiz. Signallarni tekshiring: qaysi biri hujum, qaysi biri shunchaki shovqin?',
    length: '3 smena, har biri 10 daqiqa',
    track: { kind: 'soc', total: 3 },
  },
  {
    screen: 'cases',
    title: 'Kiber tergov',
    text: 'Hujum bo‘lib o‘tgan. Dalillarni yig‘ing, voqealar zanjirini tiklang va uni qayerda to‘xtatish mumkinligini toping.',
    length: '5 ish, har biri 8–12 daqiqa',
    track: { kind: 'case', total: 5 },
  },
  {
    screen: 'lab',
    title: 'Laboratoriya',
    text: 'Parolni buzib ko‘ring, manzilni qismlarga ajrating, muhr va ruxsatlarni qo‘lda sinang.',
    length: '4 tajriba, har biri 5 daqiqa',
    track: { kind: 'lab', total: 4 },
  },
  { screen: 'shooting', title: 'Nishonlar zali', text: 'Uchib kelayotgan tahdidni tanib, qalqon nuri bilan uring. 3D mashq.', length: '3 rejim, 5 daqiqa' },
  { screen: 'quiz', title: 'Bilim sinovi', text: 'Ish joyidagi vaziyatlar bo‘yicha savollar. Natija reytingga qo‘shiladi.', length: '10 savol, 6 daqiqa' },
  { screen: 'achievements', title: 'Yutuqlar va sertifikat', text: 'Nimaga erishganingiz va sertifikatgacha nima qolgani.', length: 'Natijalar sahifasi' },
];

/** Soha zaif bo‘lsa — shu mashq tavsiya qilinadi */
export const FIELD_MODE: Record<DefenseField, TrainingMode['screen']> = {
  phishing: 'shooting',
  accounts: 'lab',
  malware: 'cases',
  data: 'cases',
  network: 'lab',
  cloud: 'soc',
  physical: 'quiz',
  incident: 'soc',
};

export const FIELD_LABELS: Record<DefenseField, { name: string; short: string }> = {
  phishing: { name: 'Fishing va aldov', short: 'Fishing' },
  accounts: { name: 'Hisob va parol', short: 'Hisoblar' },
  malware: { name: 'Zararli dasturlar', short: 'Dasturlar' },
  data: { name: 'Ma’lumot himoyasi', short: 'Ma’lumot' },
  network: { name: 'Tarmoq va qurilma', short: 'Tarmoq' },
  cloud: { name: 'Bulut xizmatlari', short: 'Bulut' },
  physical: { name: 'Ofis xavfsizligi', short: 'Ofis' },
  incident: { name: 'Hodisaga javob', short: 'Hodisa' },
};
