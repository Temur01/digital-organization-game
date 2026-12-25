import type { OwnerMatch, PieceRole } from '../../lab/address';
import type { PartKind } from '../../lab/password';
import type { LabId } from '../../lab/run';
import type { SealVerdict } from '../../lab/seal';

const group = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
const short = (n: number) => (n < 10 ? String(Math.round(n * 10) / 10).replace('.', ',') : group(n));

const YEAR = 365.25 * 86_400;

/** Soniyani tushunarli vaqtga aylantiradi */
export function timeText(seconds: number): string {
  if (seconds < 1) return 'bir zumda';
  if (seconds < 60) return `${group(seconds)} soniya`;
  if (seconds < 3600) return `${group(seconds / 60)} daqiqa`;
  if (seconds < 86_400) return `${group(seconds / 3600)} soat`;
  if (seconds < 30 * 86_400) return `${group(seconds / 86_400)} kun`;
  if (seconds < YEAR) return `${group(seconds / (30.44 * 86_400))} oy`;
  const years = seconds / YEAR;
  if (years < 1000) return `${short(years)} yil`;
  if (years < 1e6) return `${short(years / 1e3)} ming yil`;
  if (years < 1e9) return `${short(years / 1e6)} million yil`;
  if (years < 1.38e10) return `${short(years / 1e9)} milliard yil`;
  return 'koinot yoshidan ham uzoq';
}

/** Variantlar soni (log10) */
export function guessText(log: number): string {
  if (log < 6) return `${group(10 ** log)} variant`;
  if (log < 9) return `${short(10 ** (log - 6))} million variant`;
  if (log < 12) return `${short(10 ** (log - 9))} milliard variant`;
  if (log < 15) return `${short(10 ** (log - 12))} trillion variant`;
  return `1 va ${Math.round(log)} ta nol bilan yoziladigan son`;
}

export const lab = {
  title: 'Laboratoriya',
  lead: 'To‘rtta asbob. Avval erkin sinab ko‘ring, keyin topshiriqlarda o‘zingizni tekshiring.',
  back: 'Laboratoriya',
  modes: { label: 'Rejim', free: 'Erkin tajriba', tasks: 'Topshiriqlar' },
  taskCount: (n: number) => `${n} ta topshiriq`,
  resume: (n: number) => `${n}-topshiriqdan davom etadi`,
  toTasks: 'Topshiriqlarga o‘tish',
  progress: (i: number, n: number) => `${i}-topshiriq, jami ${n} ta`,
  check: 'Tekshirish',
  next: 'Keyingi topshiriq',
  finish: 'Natijani ko‘rish',
  right: 'To‘g‘ri',
  rightLate: 'To‘g‘ri, ikkinchi urinishda',
  partial: 'Yarmi to‘g‘ri',
  wrong: 'Noto‘g‘ri',
  retry: 'Hali emas, yana bir urinish bor',
  points: (n: number) => `${n} / 2 ball`,
  score: (n: number, max: number) => `${n} / ${max} ball`,
  resultTitle: 'Tajriba yakunlandi',
  resultLead: [
    'Asosiy qoidalar hali aralashib ketyapti. Erkin tajribada sinab, qaytadan urinib ko‘ring.',
    'Boshlanishi yomon emas. Ball yo‘qotgan topshiriqlaringizni pastda o‘qib chiqing.',
    'Yaxshi natija. Pastdagi izohlar qolgan xatolarni yopadi.',
    'Asbob qo‘lingizda ishlayapti. Bu qoidalarni bugun ish joyingizda ham qo‘llang.',
  ],
  again: 'Yana bir bor',
  other: 'Boshqa tajriba',
  labs: {
    parol: { title: 'Parol ustaxonasi', lead: 'Parolni bo‘laklardan yig‘ing va hujumchi uni qancha vaqtda topishini ko‘ring.' },
    manzil: { title: 'Manzil anatomiyasi', lead: 'Sayt manzilini qismlarga ajrating va uning haqiqiy egasini toping.' },
    shifr: { title: 'Shifr va muhr', lead: 'Bitta harfni almashtiring, xabarni kuzating va soxta hujjatni aniqlang.' },
    ruxsat: { title: 'Ruxsatlar stoli', lead: 'Har kimga ishi uchun yetarli ruxsat bering, ortig‘ini olib tashlang.' },
  } satisfies Record<LabId, { title: string; lead: string }>,

  parol: {
    warning: 'Bu yerda haqiqiy parolingizni yig‘mang. Bo‘laklar faqat mashq uchun, hech qayerga yuborilmaydi.',
    owner: 'Parol egasi: Malika, 1994-yil 14-martda tug‘ilgan. Hujumchi uning ijtimoiy tarmoqdagi sahifasini ko‘rgan.',
    assembled: 'Yig‘ilgan parol',
    empty: 'Pastdagi bo‘laklardan birini bosing.',
    undo: 'Oxirgisini olish',
    clear: 'Tozalash',
    dice: '5 ta tasodifiy so‘z',
    full: 'Boshqa bo‘lak sig‘maydi. Oxirgisini olib, o‘rniga boshqasini qo‘ying.',
    tray: 'Bo‘laklar',
    groups: { personal: 'Malika haqida', habit: 'Odatiy parollar', words: 'Tasodifiy so‘zlar', random: 'Parol menejeri bergan belgilar', extra: 'Qo‘shimcha' },
    kinds: {
      common: ['Ommaviy parol', 'hujumchi ro‘yxatining boshida turadi'],
      personal: ['Shaxsiy ma’lumot', 'ijtimoiy tarmoqdan topiladi'],
      name: ['Ism', 'ismlar ro‘yxatida bor'],
      word: ['Lug‘atdagi so‘z', '7 776 so‘zdan bittasi'],
      date: ['Sana', 'yuz yilda atigi 36 600 kun bor'],
      year: ['Yil', 'eng ko‘pi 120 variant'],
      sequence: ['Klaviatura qatori', 'barmoq yuradigan yo‘l oldindan ma’lum'],
      repeat: ['Takror', 'takrorlash deyarli hech narsa qo‘shmaydi'],
      random: ['Tasodifiy belgilar', 'har bir belgini alohida sinash kerak'],
    } satisfies Record<PartKind, [string, string]>,
    pinHint: 'Ustun balandligi — shu bo‘lak hujumchiga nechta variant qo‘shishi.',
    scaleTitle: 'Barcha variantni sinash vaqti',
    attacks: {
      online: { name: 'Onlayn hujum', how: 'sayt soatiga 100 ta urinishga yo‘l qo‘yadi' },
      offline: { name: 'Oflayn hujum', how: 'baza o‘g‘irlangan, soniyasiga 10 milliard urinish' },
    },
    landmarks: [
      { seconds: 1, label: '1 soniya' },
      { seconds: 3600, label: '1 soat' },
      { seconds: YEAR, label: '1 yil' },
      { seconds: 690 * YEAR, label: 'Amir Temur davridan beri' },
      { seconds: 66e6 * YEAR, label: 'Dinozavrlar davridan beri' },
    ],
    reuse: 'Shu parol boshqa saytda ham ishlatilgan va o‘sha sayt buzilgan',
    reused: 'birinchi urinishda',
    reusedNote: 'Endi uzunlik yordam bermaydi: hujumchi parolni topmaydi, tayyorini ishlatadi. Har bir saytga alohida parol kerak.',
    note: 'So‘zlar tasodifan tanlangan deb hisoblanadi. Mashhur ibora yoki qo‘shiq satri ancha tez topiladi.',
    summary: (online: string, offline: string) => `Onlayn: ${online}. Oflayn: ${offline}.`,
    goal: (time: string) => `Bu parol ${time} dosh beradi.`,
    goalInstant: 'Bu parol bir zumda topiladi.',
    faster: 'Tezroq topiladi',
    leaked: (p: string) => `Tarqalgan parol: ${p}`,
    accounts: 'Almashtirish kerak bo‘lgan parollar',
  },

  manzil: {
    roles: {
      scheme: ['Yo‘l turi', 'Yo‘lda ma’lumot shifrlanishini bildiradi. Sayt kimniki ekanini aytmaydi.'],
      user: ['Foydalanuvchi nomi', '«@» dan oldin istagan narsani yozsa bo‘ladi. Brauzer unga qarab sayt tanlamaydi.'],
      sub: ['Ichki bo‘lim', 'Buni domen egasi o‘zi nomlaydi, tanish nomni ham yozib qo‘yishi mumkin.'],
      owner: ['Saytning egasi', 'Sahifani shu domenni ro‘yxatdan o‘tkazgan odam boshqaradi.'],
      port: ['Port', 'Serverdagi eshik raqami.'],
      path: ['Papka yoki sahifa', 'Sayt ichidagi joy. Uni ham egasi istagancha nomlaydi.'],
      query: ['Qo‘shimcha ma’lumot', 'Saytga yuboriladigan sozlama.'],
    } satisfies Record<PieceRole, [string, string]>,
    zone: 'O‘yinda barcha manzillar o‘quv zonasi «.example» da. Egasi — «.example» oldidagi bitta nom, haqiqiy hayotda «.uz» yoki «.com» oldidagi nom kabi.',
    builder: {
      before: 'Egasidan oldin',
      owner: 'Egasi',
      after: 'Egasidan keyin',
      none: 'Hech narsa',
      cyrillic: 'kompaniyа.example (а — kirillcha)',
    },
    bar: 'Manzil qatori',
    controls: 'Saytni boshqaradi',
    match: {
      same: 'Haqiqiy kompaniya sayti. Oldiga va ketiga nima qo‘shilsa ham, egasi o‘zgarmadi.',
      script: 'Begona sayt. Bitta harfi kirillcha, ko‘zga esa bir xil ko‘rinadi.',
      swap: 'Begona sayt. «m» o‘rnida «r» va «n» turibdi.',
      extended: 'Begona sayt. Nomga chiziqcha bilan so‘z qo‘shilsa, butunlay yangi domen bo‘ladi.',
      other: 'Begona sayt. Tanish nom boshqa joyda turgan bo‘lsa ham, egasi boshqa.',
    } satisfies Record<OwnerMatch, string>,
    pick: 'Egasini ko‘rsatadigan bo‘lakni tanlang',
    verdict: 'Bu kompaniya.example sayti deb ishonasizmi?',
    ours: 'Ha, kompaniyaniki',
    other: 'Yo‘q, boshqa birovniki',
    magnify: 'Lupa: harflarni yaqindan ko‘rish',
    trusted: 'Kompaniya domeni',
    here: 'Shu manzildagi nom',
    cyrillic: 'kirill',
    technical: 'Brauzerning texnik yozuvi',
    technicalNote: '«xn--» manzilda lotincha bo‘lmagan harf borligini bildiradi.',
    ownerIs: (o: string) => `Egasi: ${o}.`,
  },

  shifr: {
    parts: { hash: 'Xesh', wire: 'Xabar yo‘li', seal: 'Muhr' },
    partsLabel: 'Asbob qismi',
    hashTitle: 'Bitta belgini o‘zgartiring',
    hashLead: 'Xesh — matnning 256 katakli izi. Undan matnni tiklab bo‘lmaydi, lekin matn o‘zgarsa iz ham o‘zgaradi.',
    original: 'Asl matn',
    now: 'Hozirgi matn',
    edits: 'O‘zgartirishlar',
    flipped: (n: number) => (n === 0 ? 'Matn o‘zgarmadi: 256 katakning hammasi joyida.' : `256 katakdan ${n} tasi almashdi. Yumaloq kataklar — almashganlari.`),
    beforeCheck: 'Asl matnning izi. O‘zgarishdan keyingisi javobdan so‘ng ochiladi.',
    wireTitle: 'Xabar kimdan o‘tadi',
    path: 'Yo‘l',
    http: 'http:// — shifrsiz',
    https: 'https:// — shifrlangan',
    site: 'Sayt egasi',
    honest: 'Haqiqiy do‘kon',
    fraud: 'Firibgar',
    nodes: { phone: 'Malikaning telefoni', wifi: 'Wi‑Fi egasi', site: 'Sayt egasi', fraud: 'Sayt egasi: firibgar' },
    reads: 'Parolni o‘qiydi',
    cannotRead: 'Parolni o‘qiy olmaydi',
    alsoSees: 'Qaysi saytga kirilgani baribir ko‘rinadi.',
    whoReads: 'Kim parolni o‘qiy oladi?',
    wireVerdict: {
      openHonest: 'Yo‘l ochiq: kafe tarmog‘ining egasi ham parolni ko‘rib turibdi.',
      openFraud: 'Yo‘l ham ochiq, sayt ham firibgarniki. Parolni ikkalasi ham oldi.',
      closedHonest: 'Yo‘l shifrlangan, manzil egasi ham to‘g‘ri. Parolni faqat sayt oladi.',
      closedFraud: 'Yo‘l shifrlangan, lekin u firibgarga olib boradi. HTTPS bundan himoya qilmaydi.',
    },
    sealTitle: 'Muhrni buzib ko‘ring',
    sealLead: 'Direktor buyruqni imzoladi. Imzoda matnning xeshi va kim imzolagani bor.',
    tamper: 'Summani 7 500 000 qilish',
    reseal: 'Eski muhr o‘rniga yangi xesh qo‘yish',
    sealHash: 'Muhrdagi xesh',
    docHash: 'Hozirgi matn xeshi',
    signer: 'Imzolagan',
    noSigner: 'noma’lum',
    verdict: {
      valid: 'Muhr butun: matn o‘zgarmagan va uni direktor imzolagan.',
      altered: 'Muhr buzilgan: matn imzodan keyin o‘zgargan.',
      unsigned: 'Xesh mos keldi, lekin imzo direktorniki emas. Xeshni istagan odam qayta hisoblaydi, imzoni esa faqat kalit egasi qo‘yadi.',
    } satisfies Record<SealVerdict, string>,
    chooseDoc: 'O‘zgartirilgan hujjat',
    predict: 'Taxminingiz',
    tools: { encrypt: 'Shifrlash', hash: 'Xesh', sign: 'Imzo' },
  },

  ruxsat: {
    levels: ['Yo‘q', 'Ko‘rish', 'Tahrir'],
    binary: ['Yo‘q', 'Bor'],
    howBinary: 'Katakni bosing: ruxsat beriladi yoki olinadi.',
    howLevels: 'Katakni bosgan sari ruxsat almashadi: yo‘q, ko‘rish, tahrir.',
    cell: (who: string, what: string, level: string) => `${who}, ${what}: ${level}`,
    miss: 'Yetishmaydi',
    extra: 'Ortiqcha',
    short: { miss: 'Kerak', extra: 'Ortiqcha' },
    ready: 'Hamma ishini qila oladi va hech kimda ortiqcha ruxsat yo‘q.',
    counts: (miss: number, extra: number) => `Yetishmayotgan: ${miss}. Ortiqcha: ${extra}.`,
    log: 'Shu ruxsatlar bilan nima bo‘ladi',
    works: 'Ishlay oladi',
    stuck: 'Ishi to‘xtagan',
    openAll: 'Hammasini ochish',
    closeAll: 'Hammasini yopish',
    caption: 'Kim nimaga ruxsat olgan',
    // Birinchi urinishdan keyin katak emas, faqat son ko‘rsatiladi
    after: (n: number) => `${n} ta katak ishga mos emas.`,
  },
} as const;
