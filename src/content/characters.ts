import bekArt from '../assets/characters/bek.webp';
import bekWalk from '../assets/characters/bek-walk.webp';
import colleagueMan from '../assets/characters/colleague-man.webp';
import colleagueWoman from '../assets/characters/colleague-woman.webp';
import azizWalk from '../assets/characters/aziz-walk.webp';
import guliArt from '../assets/characters/guli.webp';
import guliWalk from '../assets/characters/guli-walk.webp';
import malikaWalk from '../assets/characters/malika-walk.webp';
import type { Character, CharacterId, Outfit } from '../types/models';

export const CHARACTERS: Record<CharacterId, Character> = {
  bek: {
    id: 'bek',
    name: 'Bek',
    role: 'AKT bo‘limi dasturchi',
    shortDescription: 'Ishga birinchi kun. Hamma bilan tez til topishadi, lekin har bir xatni bosishdan oldin o‘ylab ko‘rishni o‘rganmoqda.',
    traits: ['Tezkor', 'Muloqotchan', 'Optimist'],
    quote: '«Shubhalansang — tekshir!»',
    art: bekArt,
    accent: '#3dd6c6',
    faceX: 0.62,
    walkSheet: bekWalk,
    look: {
      skin: 0xe8b48c,
      skinShade: 0xc8946c,
      hair: 0x1c1717,
      hairStyle: 'short',
      top: 0xf3ece2,
      bottom: 0x24304f,
      shoes: 0x1b1b1b,
      accent: 'lanyard',
    },
  },
  guli: {
    id: 'guli',
    name: 'Guli',
    role: 'Moliya bo‘limi tahlilchisi',
    shortDescription: 'Raqamlar va tartibni yaxshi ko‘radi. Har bir tafsilotni ko‘zdan kechirmaguncha hech narsaga ishonmaydi.',
    traits: ['Diqqatli', 'Tartibli', 'Qat’iyatli'],
    quote: '«Tafsilotda yashiringan xavfni topaman.»',
    art: guliArt,
    accent: '#a78bfa',
    faceX: 0.34,
    headTop: 6,
    walkSheet: guliWalk,
    look: {
      skin: 0xefc4a0,
      skinShade: 0xcfa07c,
      hair: 0x2a1d17,
      hairStyle: 'bun',
      top: 0x1f6b6b,
      topInner: 0xf1e6d6,
      bottom: 0x24304f,
      shoes: 0x1f2a44,
      accent: 'pocket',
    },
  },
  aziz: {
    id: 'aziz',
    name: 'Aziz',
    role: 'Loyiha koordinatori',
    shortDescription: 'Jamoani bir maqsadga jamlaydi. Shoshilinch so‘rovlarni tekshirib, muhim qarorlarni hamkasblari bilan aniqlashtiradi.',
    traits: ['Hamjihat', 'Sinchkov', 'Vazmin'],
    quote: '«Avval manbani tekshiraman, keyin javob beraman.»',
    art: colleagueMan,
    accent: '#60a5fa',
    faceX: 0.62,
    walkSheet: azizWalk,
    look: {
      skin: 0xe8b48c,
      skinShade: 0xc8946c,
      hair: 0x211b18,
      hairStyle: 'short',
      top: 0x25344f,
      topInner: 0x9bacc2,
      bottom: 0xc4a77d,
      shoes: 0x30251f,
      accent: 'none',
    },
  },
  malika: {
    id: 'malika',
    name: 'Malika',
    role: 'Ma’muriy ishlar mutaxassisi',
    shortDescription: 'Tashkiliy ishlarni puxta yuritadi. Kutilmagan xabar va ilovalarni ochishdan avval ularning manbasini tekshiradi.',
    traits: ['Tashkiliy', 'Kuzatuvchan', 'Ishonchli'],
    quote: '«Shubhali xabarni yolg‘iz hal qilmayman.»',
    art: colleagueWoman,
    accent: '#a3b18a',
    faceX: 0.42,
    headTop: 7,
    walkSheet: malikaWalk,
    look: {
      skin: 0xecc09d,
      skinShade: 0xc99a78,
      hair: 0x34231d,
      hairStyle: 'braid',
      top: 0xefe6d9,
      bottom: 0x566348,
      shoes: 0xe5d6b7,
      accent: 'none',
    },
  },
};

/** NPC illyustratsiyalari (src/assets/collegue.png dan kesilgan) */
/** Qahramon ovozi (dialoglarni ovozli o‘qish) */
export const CHARACTER_VOICE = { bek: 'male', guli: 'female', aziz: 'male', malika: 'female' } as const;

/** Xaritada hotspoti yo‘q, lekin dialogda gapiradigan jamoadoshlar ovozi */
export const SPEAKER_VOICE: Record<string, 'male' | 'female'> = { Rahbar: 'male', 'IT bo‘limi': 'male' };

export const NPC_ART = {
  man: { art: colleagueMan, faceX: 0.62 },
  woman: { art: colleagueWoman, faceX: 0.42 },
} as const;

/** Hamkasblar har missiyada o‘sha kiyimda: Sardor doim Sardorga o‘xshaydi */
export const COLLEAGUES: Record<string, { base: CharacterId; outfit: Outfit }> = {
  Dilnoza: { base: 'malika', outfit: { top: '#bfa6dc', bottom: '#3b4263', hair: '#33211a' } },
  Zarina: { base: 'malika', outfit: { top: '#f4eee4', bottom: '#33302c', hair: '#5a3320', apron: '#8f4f30' } },
  Nodira: { base: 'malika', outfit: { top: '#e39a7b', bottom: '#5d4a5c', hair: '#7a4128' } },
  Nilufar: { base: 'guli', outfit: { top: '#8c3450', inner: '#f6ece2', bottom: '#2f3444', hair: '#2a1b16', glasses: '#2b2130' } },
  Navbatchi: { base: 'guli', outfit: { top: '#274b86', inner: '#ffffff', bottom: '#22304d', hair: '#4a2c1c', badge: '#e0a83a' } },
  Sardor: { base: 'aziz', outfit: { top: '#6f4c36', inner: '#f3e8d6', bottom: '#454e60', hair: '#231a17' } },
  Usta: { base: 'aziz', outfit: { top: '#f0802a', inner: '#7f8b99', bottom: '#39435a', hair: '#3a2a20', hiVis: true } },
  Javlon: { base: 'bek', outfit: { top: '#b4cde8', inner: '#8a2f3c', bottom: '#565c68', hair: '#1c1717', glasses: '#1f2937' } },
  Jasur: { base: 'bek', outfit: { top: '#86a892', inner: '#2f4438', bottom: '#b59b74', hair: '#4b3020' } },
};

export const CHARACTER_IDS: CharacterId[] = ['bek', 'guli', 'aziz', 'malika'];

/** Profildagi jinsga mos qahramon: erkak → Bek, ayol → Guli */
export function characterForGender(gender: 'male' | 'female' | null | undefined): CharacterId | null {
  return gender === 'male' ? 'bek' : gender === 'female' ? 'guli' : null;
}

/** Atlas (ikat) naqshi ranglari — milliy aksent */
export const IKAT_COLORS = [0xd1495b, 0xf2b134, 0x2a9d8f, 0x3d5a80];

export function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}
