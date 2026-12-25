import { QUIZ_ID } from '../../quiz/engine';
import { MYTHS } from './myths';
import { QUIZ_QUESTIONS, type QuizQuestion, type QuizTopic } from './questions';

export interface QuizPack {
  /** Serverda va eng yaxshi natijalarda ishlatiladigan id — o‘zgartirilmaydi */
  id: string;
  icon: string;
  title: string;
  text: string;
  questions: QuizQuestion[];
  /** Mashq: rekord va reytingga qo‘shilmaydi (ikki variantli savollar osonroq) */
  practice?: boolean;
}

const about = (...topics: QuizTopic[]) => QUIZ_QUESTIONS.filter((q) => topics.includes(q.topic));

export const QUIZ_PACKS: QuizPack[] = [
  { id: QUIZ_ID, icon: '🎲', title: 'Aralash sinov', text: 'Barcha mavzulardan tasodifiy savollar.', questions: QUIZ_QUESTIONS },
  {
    id: 'aldov-ustalari-v1',
    icon: '🎭',
    title: 'Aldovni fosh qil',
    text: 'Fishing, soxta hamkasblar va deepfake.',
    questions: about('phishing', 'social', 'deepfake'),
  },
  {
    id: 'himoya-vositalari-v1',
    icon: '🛡️',
    title: 'Himoya ustasi',
    text: 'Parol, tarmoq va zararli dasturlar.',
    questions: about('password', 'network', 'malware'),
  },
  { id: 'malumot-qoriqchisi-v1', icon: '🗂️', title: 'Ma’lumot qo‘riqchisi', text: 'Maxfiy ma’lumot va kundalik odatlar.', questions: about('data', 'facts') },
  {
    id: 'bulut-mobil-v1',
    icon: '☁️',
    title: 'Bulut va telefon',
    text: 'Ulashilgan fayllar, ruxsatlar va APK.',
    questions: about('cloud', 'mobile'),
  },
  {
    id: 'ofis-hamkorlar-v1',
    icon: '🏢',
    title: 'Ofis va hamkorlar',
    text: 'Mehmonlar, hujjatlar va pudratchilar.',
    questions: about('physical', 'supply'),
  },
  { id: 'hodisaga-javob-v1', icon: '🚨', title: 'Hodisaga javob', text: 'Xato yoki hujumdan keyingi ilk qadamlar.', questions: about('incident') },
  { id: 'haqiqat-afsona-v1', icon: '⚖️', title: 'Haqiqat yoki afsona', text: 'Tezkor mashq: har savolda faqat ikki tanlov.', questions: MYTHS, practice: true },
];

/** Eski saqlangan sessiyada id bo‘lmasligi mumkin — aralash sinov */
export const packById = (id: string | undefined): QuizPack => QUIZ_PACKS.find((p) => p.id === id) ?? QUIZ_PACKS[0]!;
