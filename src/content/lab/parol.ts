import type { Dictionary } from '../../lab/password';
import type { LabTask } from '../../lab/run';

/** Tasodifiy tanlash uchun qisqa ro‘yxat; hisobda hujumchi ro‘yxati 7 776 so‘z deb olinadi */
export const WORDS = [
  'tarvuz',
  'soat',
  'kema',
  'sandiq',
  'lampa',
  'bulut',
  'daraxt',
  'qovun',
  'gilam',
  'paxta',
  'chelak',
  'somsa',
  'tulki',
  'ariq',
  'bodring',
  'qalam',
  'narvon',
  'sovun',
  'tarozi',
  'chumoli',
  'deraza',
  'bahor',
  'kaptar',
  'ustun',
  'samovar',
  'ignachi',
  'poyabzal',
  'shamol',
  'tandir',
  'limon',
  'qayiq',
  'zanjir',
] as const;

export const DICTIONARY: Dictionary = {
  common: ['parol', 'password', 'qwerty', 'admin', 'salom', '12345', '123456', 'qwerty123'],
  names: ['malika', 'sarvar', 'nilufar', 'jasur', 'aziza', 'bek', 'guli', 'dilnoza'],
  words: WORDS,
};

export type ChipGroup = 'words' | 'random' | 'personal' | 'habit' | 'extra';
export interface PasswordChip {
  id: string;
  text: string;
  group: ChipGroup;
}

const chips = (group: ChipGroup, texts: string[]): PasswordChip[] => texts.map((text) => ({ id: `${group}:${text}`, text, group }));

export const PASSWORD_CHIPS: PasswordChip[] = [
  ...chips('personal', ['Malika', '14031994', '1994']),
  ...chips('habit', ['P@r0l', 'qwerty', '12345']),
  ...chips('words', ['tarvuz', 'kema', 'sandiq', 'lampa', 'chumoli', 'soat']),
  ...chips('random', ['xK7$', 'm9Tq', 'w@4Z', 'R8#v']),
  ...chips('extra', ['-', '!', '2026']),
];

/** Uydirma parol egasi: hujumchi uning sahifasini ko‘rgan */
export const PASSWORD_OWNER = { name: 'Malika', birth: '1994-yil 14-mart', personal: ['malika', '14031994', '1994'] };

export const MAX_CHIPS = 10;

export type PasswordTask = LabTask &
  (
    | { type: 'build'; attack: 'online' | 'offline'; years: number }
    | { type: 'weaker'; options: { text: string; personal?: string[] }[] }
    | { type: 'reuse'; leaked: string; accounts: { id: string; name: string; password: string; change: boolean }[] }
  );

export const PASSWORD_TASKS: PasswordTask[] = [
  {
    id: 'online-100',
    type: 'build',
    attack: 'online',
    years: 100,
    field: 'accounts',
    tries: 2,
    prompt: 'Malikaga pochta uchun parol yig‘ing. U onlayn hujumga kamida 100 yil dosh bersin.',
    hint: 'Ism, sana va mashhur parollarni hujumchi birinchi bo‘lib sinaydi. Malikaga aloqasi yo‘q bo‘laklarni qo‘shing.',
    lesson:
      'Sayt urinishlar sonini cheklasa, Malikaga aloqasi yo‘q uchta tasodifiy so‘z ham onlayn hujumni to‘xtatadi. Ism va sana esa deyarli hech narsa qo‘shmaydi.',
  },
  {
    id: 'weaker-leet',
    type: 'weaker',
    field: 'accounts',
    tries: 1,
    prompt: 'Ikki paroldan qaysi biri tezroq topiladi?',
    options: [{ text: 'kema-lampa-soat-tarvuz' }, { text: 'P@r0l2026!' }],
    lesson:
      '«a» o‘rniga «@», «o» o‘rniga «0» qo‘yish yangilik emas: parol topadigan dasturlar bu almashtirishlarni o‘zi sinaydi. Oxiriga yil va undov qo‘shish ham odatiy qolip.',
  },
  {
    id: 'weaker-short-phrase',
    type: 'weaker',
    field: 'accounts',
    tries: 1,
    prompt: 'Endi-chi, qaysi biri tezroq topiladi?',
    options: [{ text: 'soatkema' }, { text: 'xK7$m9Tq' }],
    lesson:
      'Ikkalasi ham 8 belgi, lekin «soatkema» hujumchi uchun 8 harf emas, atigi 2 ta so‘z. So‘zli parolning kuchi so‘zlar sonida: kamida 5 ta tasodifiy so‘z oling.',
  },
  {
    id: 'offline-10',
    type: 'build',
    attack: 'offline',
    years: 10,
    field: 'accounts',
    tries: 2,
    prompt: 'Sayt bazasi o‘g‘irlandi, endi urinishlarni hech kim cheklamaydi. Oflayn hujumga 10 yil dosh beradigan parol yig‘ing.',
    hint: 'Bu yerda hisob soniyasiga milliardlab urinish bilan ketadi. Yana so‘z yoki tasodifiy bo‘lak qo‘shib uzaytiring.',
    lesson: 'Oflayn hujumda 8 belgili murakkab parol bir necha kunda topiladi. 5 ta tasodifiy so‘z yoki parol menejeri yaratgan uzun parol yillarga yetadi.',
  },
  {
    id: 'reuse',
    type: 'reuse',
    field: 'accounts',
    tries: 2,
    prompt: 'Kitob do‘konining bazasi tarqaldi, Sarvarning paroli endi hammaga ma’lum. Sarvar qaysi parollarni hoziroq almashtirishi kerak?',
    leaked: 'Sarvar2019!',
    accounts: [
      { id: 'portal', name: 'Ichki portal', password: 'gilam-ariq-tulki-bahor-limon', change: false },
      { id: 'mail', name: 'Ish pochtasi', password: 'Sarvar2019!', change: true },
      { id: 'shop', name: 'Kitob do‘koni', password: 'Sarvar2019!', change: true },
      { id: 'disk', name: 'Bulut disk', password: 'Sarvar2020!', change: true },
    ],
    hint: 'Aynan bir xil parollardan tashqari unga juda o‘xshashlarini ham tekshiring: raqamni bittaga oshirib ko‘rish oson.',
    lesson:
      'Tarqalgan parolni hujumchi boshqa saytlarda ham sinaydi, yilini o‘zgartirib ham ko‘radi. Har bir hisobga alohida parol va ikki bosqichli tasdiq shu zanjirni uzadi.',
  },
];
