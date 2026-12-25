import type { AchievementGroup, AchievementId } from '../../achievements/engine';

export const ACHIEVEMENT_TEXT: Record<AchievementId, { name: string; how: string }> = {
  'mission-first': { name: 'Ilk missiya', how: 'Bitta missiyani yakunlang.' },
  'mission-half': { name: 'Yo‘lning yarmi', how: 'Yettita missiyani yakunlang.' },
  'mission-all': { name: 'Hamma xona tekshirildi', how: 'O‘n to‘rtta missiyaning hammasini yakunlang.' },
  'stars-half': { name: 'Yulduzlar yarmi', how: 'Missiyalarda 21 ta yulduz to‘plang.' },
  'stars-all': { name: 'To‘liq yulduz', how: 'Har bir missiyani uch yulduz bilan yakunlang.' },
  'clean-one': { name: 'Birinchi qarordayoq', how: 'Bitta missiyada har bir qarorni birinchi tanlovdayoq xavfsiz qiling.' },
  'clean-seven': { name: 'Barqaror qaror', how: 'Yettita missiyaning oxirgi urinishida har bir qaror birinchi tanlovdayoq xavfsiz bo‘lsin.' },
  'clues-three': { name: 'Sinchkov ko‘z', how: 'Uchta missiyaning oxirgi urinishida barcha belgilarni toping.' },

  'quiz-first': { name: 'Bilim tekshirildi', how: 'Bitta bilim sinovini yakunlab, ball oling.' },
  'quiz-every': { name: 'Har mavzudan', how: 'Barcha sinovlarda va nishonlar zalidagi «Tahdid ovi»da ball oling.' },
  'quiz-master': { name: 'Aniq javoblar', how: 'Bitta sinovda eng yuqori ballning 90 foizini to‘plang. Tezkor mashq hisobga kirmaydi.' },
  'hunt-sharp': { name: 'O‘tkir nigoh', how: 'Nishonlar zalidagi «Tahdid ovi»da eng yuqori ballning 70 foizini to‘plang.' },

  'soc-all': { name: 'Uch smena navbatchisi', how: 'Tong, kun va tun smenalaridan kamida bittadan yulduz oling.' },
  'soc-night': { name: 'Tungi navbat', how: 'Tun smenasini uch yulduz bilan topshiring.' },
  'case-first': { name: 'Birinchi ish yopildi', how: 'Bitta kiber tergovdan kamida bir yulduz oling.' },
  'case-all': { name: 'Hamma ish yopildi', how: 'Beshta tergovning har biridan kamida bir yulduz oling.' },
  'lab-all': { name: 'Tajribadan o‘tgan', how: 'To‘rtta laboratoriya ishining har biridan kamida bir yulduz oling.' },
  'centre-stars': { name: 'Markaz ustasi', how: 'Smena, tergov va laboratoriyada jami 24 ta yulduz to‘plang.' },

  'streak-three': { name: 'Uch kun ketma-ket', how: 'Kunlik mashqni uch kun uzluksiz bajaring.' },
  'streak-seven': { name: 'Bir hafta uzluksiz', how: 'Kunlik mashqni yetti kun uzluksiz bajaring.' },
  'daily-thirty': { name: 'O‘ttiz kunlik odat', how: 'Kunlik mashqni jami 30 kun bajaring. Kunlar ketma-ket bo‘lishi shart emas.' },

  'field-strong': { name: 'Kuchli soha', how: 'Himoya sohalaridan birida darajani 80 foizga yetkazing.' },
  'field-even': { name: 'Ochiq joy qolmadi', how: 'Sakkiz sohaning har birida darajani 50 foizga yetkazing.' },
  'shield-strong': { name: 'Mustahkam qalqon', how: 'Umumiy qalqon darajasini 80 foizga yetkazing.' },
};

export const GROUP_TEXT: Record<AchievementGroup, { name: string; go: string }> = {
  missions: { name: 'Missiyalar', go: 'Missiyalar xaritasi' },
  quizzes: { name: 'Bilim sinovlari', go: 'Sinovlarni ochish' },
  centre: { name: 'Smena, tergov, laboratoriya', go: 'Mashq markazi' },
  habit: { name: 'Kunlik odat', go: 'Kunlik mashq' },
  shield: { name: 'Qalqon', go: 'Qalqonni ko‘rish' },
};

export const achievements = {
  title: 'Yutuqlar',
  lead: 'Har bir muhr aniq natija uchun beriladi. Sertifikat 14 ta missiya va 60 foizlik qalqondan keyin ochiladi.',
  earnedCount: (n: number, total: number) => `${total} ta muhrdan ${n} tasi olingan`,
  groupCount: (n: number, total: number) => `${n} / ${total}`,
  groupCountLabel: (n: number, total: number) => `${total} tadan ${n} tasi olingan`,
  earned: 'Olingan',
  notEarned: 'Hali olinmagan',
  progress: (value: number, target: number, percent: boolean) => (percent ? `${value}% / ${target}%` : `${value} / ${target}`),
  nearest: 'Eng yaqin muhrlar',
  nearestEmpty: 'Birorta mashg‘ulotni boshlang: bu yerda tugashiga oz qolgan muhrlar chiqadi.',
  allEarned: 'Barcha muhrlar olingan.',
} as const;

export const certificate = {
  heading: 'Sertifikat',
  locked: 'Sertifikat ochilishi uchun ikkala shart ham bajarilishi kerak.',
  missions: 'Missiyalar',
  missionsLeft: (n: number) => `Yakunlanmagan missiyalar: ${n} ta`,
  missionsMet: 'Barcha missiyalar yakunlangan.',
  shield: 'Qalqon darajasi',
  shieldLeft: (now: number, need: number) => `Hozir ${now}%, kerak: ${need}%. Avval shu sohalarni mashq qiling:`,
  shieldMet: 'Qalqon yetarli darajada.',
  met: 'Bajarildi',
  notMet: 'Bajarilmagan',
  toMap: 'Missiyalar xaritasi',
  toDaily: 'Kunlik mashqqa o‘tish',
  ready: 'Sertifikat tayyor. Uni A4 qog‘ozga yotiq holatda chop eting yoki chop etish oynasida PDF qilib saqlang.',
  print: 'Chop etish',
  guest: (name: string) => `Hisobga kirmagansiz, shuning uchun sertifikatda qahramon ismi (${name}) turibdi. O‘z ismingiz chiqishi uchun hisobga kiring.`,
  signIn: 'Hisobga kirish',
  previewLabel: 'Sertifikat ko‘rinishi',

  paperTitle: 'Sertifikat',
  body: (missions: number) =>
    `kiberxavfsizlik bo‘yicha o‘quv o‘yinining ${missions} ta missiyasini yakunladi va xavfli vaziyatlarda to‘g‘ri qaror qabul qilishni mashq qildi.`,
  org: 'Tashkilot',
  date: 'Berilgan sana',
  stars: 'Yulduzlar',
  starsValue: (n: number, max: number) => `${max} tadan ${n} ta`,
  level: 'Qalqon darajasi',
  fields: 'Himoya sohalari bo‘yicha daraja',
  honest: 'Bu o‘quv o‘yinining sertifikati. U rasmiy malaka hujjati emas va davlat namunasidagi hujjat o‘rnini bosmaydi.',
} as const;
