import type { Outcome, Tone } from '../../soc/engine';
import type { EvidenceView, Grade, Severity, ShiftId, Verdict } from '../../soc/types';

/** Navbatchi smena matnlari. Ogohlantirishlarning o‘zi src/content/soc/ da */
export const soc = {
  title: 'Navbatchi smena',
  lead: 'Bugun xavfsizlik navbatchisi sizsiz. Tizim sakkizta ogohlantirish yig‘ib qo‘ydi: qaysi biri haqiqiy tahdid, qaysi biri oddiy ish?',
  rulesTitle: 'Smena qanday o‘tadi',
  rules: [
    { title: 'Dalilni tanlab oching', text: 'Har bir dalil smena vaqtidan bir necha daqiqa oladi. Hammasini ochishga vaqt yetmaydi.' },
    { title: 'Xulosa chiqaring', text: 'Zararsiz bo‘lsa, yoping. Chora kerak bo‘lsa, eng mosini tanlang: kuchsizi ham, haddan oshgani ham zarar keltiradi.' },
    { title: 'Darajaga ko‘r-ko‘rona ishonmang', text: 'Tizim «yuqori» degani oddiy ish, «past» degani haqiqiy hujum bo‘lishi mumkin.' },
  ],
  noRush: 'Vaqt faqat dalil ochganda kamayadi. O‘ylab olishga shoshilmang.',
  shiftsTitle: 'Smenani tanlang',
  shifts: {
    tong: { name: 'Tonggi smena', level: 'Yengil', text: 'Tunda yig‘ilgan ogohlantirishlar. Dalillar aniq, vaqt yetarli.' },
    kun: { name: 'Kunduzgi smena', level: 'O‘rtacha', text: 'Ish qizigan payt. Bitta hujum hozir davom etyapti.' },
    tun: { name: 'Tungi smena', level: 'Qiyin', text: 'Rejali ishlar bilan hujum bir vaqtga to‘g‘ri keldi. Ularni adashtirmang.' },
  } satisfies Record<ShiftId, { name: string; level: string; text: string }>,
  shiftFacts: (alerts: number, minutes: number) => `${alerts} ta ogohlantirish, ${minutes} daqiqa`,
  start: 'Boshlash',
  startLabel: (name: string) => `${name}ni boshlash`,
  resume: 'Davom etish',
  resumeTitle: (name: string) => `${name} tugallanmagan`,
  resumeText: (done: number, total: number) => `${total} tadan ${done} ta ogohlantirish bo‘yicha qaror qilingan.`,
  replaceTitle: 'Yangi smena boshlansinmi?',
  replaceText: 'Tugallanmagan smenadagi qarorlaringiz o‘chadi.',
  replaceConfirm: 'Yangisini boshlash',

  backToShifts: 'Smenalar',
  timeLeft: 'Qolgan vaqt',
  minutes: (n: number) => `${n} daqiqa`,
  defense: 'Himoya',
  trust: 'Ishonch',
  outOf100: (n: number) => `100 dan ${n}`,

  steps: { queue: 'Navbat', evidence: 'Dalillar', decision: 'Qaror' },
  stepsLabel: 'Smena bosqichlari',
  queueTitle: 'Ogohlantirishlar',
  queueDone: (done: number, total: number) => `${total} tadan ${done} tasi hal qilindi`,
  queueKeys: 'Navbatda yurish:',
  queueKeysOr: 'yoki',
  severity: { low: 'Past', medium: 'O‘rta', high: 'Yuqori' } satisfies Record<Severity, string>,
  severityLabel: (s: string) => `Tizim bergan daraja: ${s}`,
  status: { ok: 'To‘g‘ri', partial: 'Qisman', wrong: 'Xato' } satisfies Record<Tone, string>,

  evidenceTitle: 'Dalillar',
  evidenceHint: 'Savolga javob beradigan dalilni tanlang. Hammasini ochish shart emas.',
  evidenceAfter: 'Qaror qabul qilindi. Endi qolgan dalillarni bepul ko‘rishingiz mumkin.',
  inspect: 'Tekshirish',
  show: 'Ko‘rish',
  tooLong: 'Vaqt yetmaydi',
  outOfTime: 'Smena vaqti tugadi. Qolgan ogohlantirishlar bo‘yicha ochilgan dalillarga qarab qaror qiling.',
  nothingFits: 'Qolgan vaqt bu yerdagi dalillarga yetmaydi. Bor ma’lumotga qarab qaror qiling.',
  decisive: 'Hal qiluvchi',
  scrollable: 'Jurnal jadvali',
  explanation: 'Qaror izohi',
  opened: (label: string, left: number) => `${label} ochildi. ${left} daqiqa qoldi.`,
  evidenceTypes: {
    log: 'Jurnal',
    mail: 'Xat',
    access: 'Kirish kartasi',
    chat: 'Yozishma',
    record: 'Hujjat',
    volume: 'Grafik',
  } satisfies Record<EvidenceView['type'], string>,
  me: 'Siz',
  cardHolder: 'Karta egasi',
  cardNumber: 'Karta',

  decisionTitle: 'Qaroringiz',
  verdictQuestion: 'Bu ogohlantirish nimani bildiradi?',
  verdicts: { harmless: 'Zararsiz', threat: 'Chora kerak' } satisfies Record<Verdict, string>,
  verdictHints: { harmless: 'Oddiy sababi bor, ogohlantirishni yopaman', threat: 'Haqiqiy xavf, harakat qilaman' } satisfies Record<Verdict, string>,
  responseQuestion: 'Qaysi chorani ko‘rasiz?',
  confirm: 'Qarorni tasdiqlash',
  needVerdict: 'Avval xulosani tanlang.',
  needResponse: 'Endi chorani tanlang.',
  noEvidenceWarning: 'Hali birorta dalil ochmadingiz. Qaror qilish mumkin, lekin dalil uchun ball berilmaydi.',
  toDecision: 'Qarorga o‘tish',

  points: (n: number) => (n > 0 ? `+${n} ball` : 'Ball berilmadi'),
  resultHead: (o: Outcome): string => {
    if (!o.verdictOk) return o.grade ? 'Bu zararsiz hodisa edi' : 'Haqiqiy tahdid o‘tkazib yuborildi';
    if (o.grade === 'ok') return 'Tahdid topildi, chora to‘liq emas';
    if (o.grade === 'weak') return 'Tahdid topildi, chora yetarli emas';
    if (o.grade === 'drastic') return 'Tahdid topildi, chora zarar keltirdi';
    return o.grade ? 'Tahdid topildi va to‘xtatildi' : 'To‘g‘ri, bu zararsiz edi';
  },
  yourResponse: 'Siz tanlagan chora',
  bestResponse: 'Eng yaxshi chora',
  whyTitle: 'Nima bo‘ldi',
  keyEvidence: 'Buni ko‘rsatgan dalil',
  notOpened: 'ochilmagan',
  ifMissed: 'E’tiborsiz qolsa',
  habit: 'Xodim o‘rnida nima qilasiz',
  meterDefense: (n: number) => `Himoya ${n} ga tushdi`,
  meterTrust: (n: number) => `Xodimlar ishonchi ${n} ga tushdi`,
  next: 'Keyingi ogohlantirish',
  handOver: 'Smenani topshirish',

  reportTitle: (name: string) => `${name}: hisobot`,
  reportLead: (stars: number, defense: number, trust: number): string => {
    if (stars === 3) return 'Smena toza topshirildi. Hujumlar to‘xtatildi, xodimlar bekorga bezovta bo‘lmadi.';
    if (defense < 60) return 'Bir nechta haqiqiy tahdid ichkarida qoldi. Keyingi smenada past darajali ogohlantirishlarni ham oching.';
    if (trust < 70) return 'Ortiqcha choralar xodimlarning ishiga xalaqit berdi. Keyingi smenada avval oddiy sababini qidiring.';
    if (stars === 2) return 'Yaxshi smena. Quyidagi ro‘yxatda qayerda ball yo‘qotganingiz ko‘rinadi.';
    return 'Ro‘yxatdagi izohlarni o‘qib chiqing va shu smenani yana bir bor sinab ko‘ring.';
  },
  score: 'Ball',
  scoreOf: (max: number) => `/ ${max}`,
  scoreDecisions: 'Qarorlar uchun',
  scoreTime: 'Tejalgan vaqt uchun',
  stateTitle: 'Tashkilot holati',
  handoverTitle: 'Topshirish ro‘yxati',
  handoverLead: 'Qatorni ochsangiz, izoh chiqadi.',
  colAlert: 'Ogohlantirish',
  colYours: 'Sizning qaroringiz',
  colRight: 'To‘g‘ri qaror',
  colPoints: 'Ball',
  again: 'Shu smenani qayta o‘ynash',
  nextShift: 'Keyingi smena',
} as const;

export const GRADE_LABELS: Record<Grade, string> = {
  best: 'eng yaxshi chora',
  ok: 'qisman yetarli',
  weak: 'yetarli emas',
  drastic: 'haddan oshgan',
};
