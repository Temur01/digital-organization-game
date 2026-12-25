import { addDays } from '../../progress/dates';

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

/** 25-dekabr */
export function formatDay(day: string): string {
  const [, m, d] = day.split('-').map(Number);
  return `${d}-${MONTHS[m! - 1]}`;
}
/** 2026-yil 25-dekabr */
export const formatFullDay = (day: string) => `${day.slice(0, 4)}-yil ${formatDay(day)}`;

/** bugun, ertaga yoki sana */
export const relativeDay = (day: string, today: string) => (day <= today ? 'bugun' : day === addDays(today, 1) ? 'ertaga' : formatDay(day));

export const WEEKDAYS = [
  { short: 'Du', full: 'dushanba' },
  { short: 'Se', full: 'seshanba' },
  { short: 'Cho', full: 'chorshanba' },
  { short: 'Pa', full: 'payshanba' },
  { short: 'Ju', full: 'juma' },
  { short: 'Sha', full: 'shanba' },
  { short: 'Ya', full: 'yakshanba' },
] as const;

export const daily = {
  title: 'Kunlik mashq',
  lead: 'Kuniga beshta savol, taxminan uch daqiqa. Xato qilgan savolingiz esda qolguncha qaytib keladi.',
  practiceTitle: 'Xatolar ustida mashq',
  back: 'Kunlik mashq',

  today: {
    heading: 'Bugungi to‘plam',
    review: 'avval xato qilgan savolingiz',
    weak: (fields: string) => `ko‘proq mashq kerak bo‘lgan sohalardan: ${fields}`,
    mix: 'boshqa mavzulardan',
    start: 'Mashqni boshlash',
    resume: (n: number, total: number) => `Davom ettirish: ${n}-savol, jami ${total} ta`,
    empty: 'Hozircha savollar yo‘q.',
  },

  done: {
    heading: 'Bugungi mashq bajarildi',
    score: (n: number, total: number) => `${total} ta savoldan ${n} tasiga to‘g‘ri javob berdingiz.`,
    noScore: 'Bugungi kun belgilandi.',
    next: (day: string) => `Keyingi to‘plam ertaga, ${day} kuni ochiladi.`,
  },

  practice: {
    button: 'Xatolar ustida mashq qilish',
    note: 'Bu qo‘shimcha mashq, u seriyaga yangi kun qo‘shmaydi.',
    heading: 'Qo‘shimcha mashq tugadi',
    score: (n: number, total: number) => `${total} ta savoldan ${n} tasi to‘g‘ri.`,
  },

  streak: {
    heading: 'Seriya',
    days: (n: number) => `${n} kun ketma-ket`,
    none: 'Yangi seriya bugungi mashqdan boshlanadi.',
    first: 'Birinchi mashqdan keyin shu yerda belgi paydo bo‘ladi.',
    keep: 'Bugungi mashq seriyani davom ettiradi.',
    kept: 'Bugungi kun hisobga olindi.',
    longest: (n: number) => `Eng uzun seriya: ${n} kun`,
    calendar: 'So‘nggi besh hafta',
    done: 'mashq bajarilgan',
    notDone: 'mashq qilinmagan',
    today: 'bugun',
    legendDone: 'mashq qilingan kun',
  },

  book: {
    heading: 'Xatolar daftari',
    empty: 'Daftar bo‘sh. Kunlik mashq yoki bilim sinovida xato qilsangiz, savol shu yerga tushadi va ertasiga qaytadi.',
    how: 'Xato qilingan savol 1 kundan keyin qaytadi. To‘g‘ri javob bersangiz, keyingi safar 3 kundan, so‘ng 7 kundan keyin so‘raladi. Uch marta vaqtida to‘g‘ri javob berilgan savol daftardan chiqadi.',
    total: (n: number) => `Daftarda ${n} ta savol`,
    when: 'Qachon qaytadi',
    count: 'Savollar',
    questions: (n: number) => `${n} ta savol`,
  },

  play: {
    progress: (n: number, total: number) => `${n}-savol, jami ${total} ta`,
    options: 'Javob variantlari',
    reason: {
      review: () => 'Bu savolda avval xato qilgansiz.',
      weak: (field: string) => `«${field}» hozir past darajadagi sohalaringizdan biri.`,
      untried: (field: string) => `«${field}» sohasida hali mashq qilmagansiz.`,
      mix: (field: string) => `Bugungi tasodifiy savol, soha: «${field}».`,
    },
    correct: 'To‘g‘ri',
    wrong: 'Noto‘g‘ri',
    rightAnswer: 'To‘g‘ri javob',
    yourAnswer: 'Sizning javobingiz',
    why: 'Nega shunday',
    next: 'Keyingi savol',
    finish: 'Natijani ko‘rish',
    comesBack: 'Bu savol ertadan boshlab yana so‘raladi.',
  },

  summary: {
    heading: 'Savollar bo‘yicha',
    returns: (when: string) => `Yana so‘raladi: ${when}`,
    left: 'Daftardan chiqdi',
    ok: 'To‘g‘ri javob berildi',
  },
} as const;
