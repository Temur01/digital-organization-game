import { tashkentDate, type Week } from '../../app/week';

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

/** «21–27-dekabr» yoki «28-dekabr – 3-yanvar» */
function range({ start, end }: Week): string {
  const a = tashkentDate(start);
  const b = tashkentDate(end - 1);
  return a.month === b.month ? `${a.day}–${b.day}-${MONTHS[b.month]}` : `${a.day}-${MONTHS[a.month]} – ${b.day}-${MONTHS[b.month]}`;
}

function left(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return hours > 0 ? `${days} kun ${hours} soat` : `${days} kun`;
  return hours > 0 ? `${hours} soat ${minutes % 60} daqiqa` : `${minutes} daqiqa`;
}

export const board = {
  title: 'Reyting',
  back: 'Orqaga',
  lead: 'Har hafta hamma noldan boshlaydi, umumiy hisob esa saqlanib qoladi.',
  loading: 'Yuklanmoqda…',
  error: 'Reytingni yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.',
  retry: 'Qayta urinish',
  notConfigured: 'Reyting uchun server ulanmagan.',
  tabsLabel: 'Reyting davri',
  tabs: { week: 'Shu hafta', all: 'Hamma vaqt' },
  range,
  timeLeft: (ms: number) => `Yakunlanishiga ${left(ms)} qoldi`,
  allPeriod: 'O‘yin boshlangandan beri',
  columns: { rank: 'O‘rin', name: 'Ishtirokchi', stars: 'Yulduz', points: 'Ball' },
  caption: { week: 'Haftalik reyting', all: 'Umumiy reyting' },
  you: 'Siz',
  first: (points: number) => `Siz birinchi o‘rindasiz: ${points} ball.`,
  tiedFirst: (points: number) => `Siz birinchi o‘rinni bo‘lishyapsiz: ${points} ball.`,
  place: (rank: number, gap: number) =>
    gap > 0
      ? `Siz ${rank}-o‘rindasiz. Yuqoridagi ishtirokchigacha ${gap} ball.`
      : `Siz ${rank}-o‘rindasiz. Yuqoridagi bilan ballingiz teng, uning yulduzi ko‘proq.`,
  placeOnly: (rank: number) => `Siz ${rank}-o‘rindasiz.`,
  notListed: {
    week: 'Bu hafta hali ballingiz yo‘q. Bitta mashq yoki missiya sizni jadvalga qo‘shadi.',
    all: 'Siz hozircha birinchi 100 talikda emassiz.',
  },
  empty: {
    week: 'Bu hafta hali hech kim ball to‘plamadi. Jadvalni siz boshlab berishingiz mumkin.',
    all: 'Hali hech kim ball to‘plamadi. Jadvalni siz boshlab berishingiz mumkin.',
  },
  weeklyMissing: 'Haftalik reyting bu serverda hali yoqilmagan. Hozircha umumiy reytingni ko‘rsatyapmiz.',
  rulesTitle: 'Ball qanday hisoblanadi',
  rules: {
    week: [
      { what: 'Missiya, smena, tergov ishi, tajriba', worth: 'Har biri 100 ballgacha' },
      { what: 'Bilim sinovi', worth: 'Eng yaxshi bitta natija, 100 ballgacha' },
      { what: 'Kunlik mashq', worth: 'Kuniga 20 ballgacha' },
    ],
    all: [
      { what: 'Missiya', worth: 'Har biridagi eng yaxshi ball' },
      { what: 'Bilim sinovi', worth: 'Eng yuqori rekord' },
    ],
  },
  rulesNote: {
    week: 'Qayta o‘ynasangiz, faqat eng yaxshi natija hisoblanadi. Hafta dushanba kuni 00:00 da (Toshkent vaqti) yangilanadi.',
    all: 'Qayta o‘ynasangiz, faqat eng yaxshi natija hisoblanadi. Mashq markazidagi natijalar faqat haftalik reytingga kiradi.',
  },
  guest: 'Natijalaringiz jadvalga tushishi uchun hisobingizga kiring.',
  signIn: 'Hisobga kirish',
  offline: 'Natijalaringiz shu brauzerda saqlanadi, mashqlar esa odatdagidek ishlaydi.',
  privacy: 'Boshqalar faqat ismingizni, familiyangizning bosh harfini, ball va yulduzlaringizni ko‘radi.',
  toHub: 'Mashq markaziga o‘tish',
} as const;
