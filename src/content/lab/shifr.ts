import type { LabTask } from '../../lab/run';

export interface Edit {
  id: string;
  label: string;
  find: string;
  replace: string;
}

export const SENTENCE = 'Karimovga 1 500 000 so‘m o‘tkazilsin.';
export const EDITS: Edit[] = [
  { id: 'amount', label: '1 o‘rniga 7', find: '1 500', replace: '7 500' },
  { id: 'name', label: 'o o‘rniga a', find: 'Karimov', replace: 'Karimav' },
  { id: 'dot', label: 'Nuqtani o‘chirish', find: 'sin.', replace: 'sin' },
];
export const applyEdits = (text: string, ids: readonly string[]) => EDITS.reduce((t, e) => (ids.includes(e.id) ? t.replace(e.find, e.replace) : t), text);

export const SIGNER = 'Direktor';
export const WIRE_MESSAGE = 'login: malika, parol: tulki-ariq';

export interface SealedDoc {
  id: string;
  title: string;
  /** Muhr bosilgan paytdagi matn */
  sealed: string;
  /** Hozir qo‘lingizdagi matn */
  current: string;
}

export type CipherTool = 'encrypt' | 'hash' | 'sign';

export type CipherTask = LabTask &
  (
    | { type: 'flip'; edit: string; options: { id: string; label: string }[]; answer: string }
    | { type: 'seal'; docs: SealedDoc[]; answer: string }
    | { type: 'wire'; encrypted: boolean; honest: boolean; site: string }
    | { type: 'tools'; jobs: { id: string; text: string; answer: CipherTool }[] }
  );

export const CIPHER_TASKS: CipherTask[] = [
  {
    id: 'avalanche',
    type: 'flip',
    field: 'data',
    tries: 1,
    prompt: 'To‘lov buyrug‘ida bitta raqam o‘zgaradi: 1 500 000 o‘rniga 7 500 000. Xeshning 256 katagidan nechtasi almashadi?',
    edit: 'amount',
    options: [
      { id: 'one', label: 'Bittasi, chunki bitta belgi o‘zgardi' },
      { id: 'few', label: 'Raqam turgan joydagi 8 tasi' },
      { id: 'half', label: 'Taxminan yarmi' },
      { id: 'all', label: 'Hammasi' },
    ],
    answer: 'half',
    lesson: 'Eng kichik o‘zgarish ham xeshning taxminan yarmini almashtiradi. Shuning uchun xeshlarni solishtirsangiz, hujjatga tegilgani darrov bilinadi.',
  },
  {
    id: 'altered-doc',
    type: 'seal',
    field: 'data',
    tries: 2,
    prompt: 'Uchta hujjat muhr bilan keldi. Qaysi biri muhr bosilgandan keyin o‘zgartirilgan?',
    docs: [
      { id: 'lease', title: 'Ijara shartnomasi', sealed: 'Ijara muddati: 12 oy.', current: 'Ijara muddati: 12 oy.' },
      { id: 'supply', title: 'Yetkazib berish shartnomasi', sealed: 'Oldindan to‘lov: 30 foiz.', current: 'Oldindan to‘lov: 80 foiz.' },
      { id: 'order', title: 'Ta’til buyrug‘i', sealed: 'Ta’til 5-iyuldan boshlanadi.', current: 'Ta’til 5-iyuldan boshlanadi.' },
    ],
    answer: 'supply',
    hint: 'Matnning o‘zi hech narsani aytmaydi. Muhrdagi xesh bilan hozirgi matn xeshini solishtiring.',
    lesson:
      'Muhrdagi xesh hozirgi matn xeshiga mos kelmadi, demak matn keyin o‘zgargan. Bunday hujjatni ishlatmang va yuborgan odamdan boshqa kanal orqali so‘rang.',
  },
  {
    id: 'open-wifi',
    type: 'wire',
    field: 'network',
    tries: 2,
    prompt: 'Malika kafe Wi‑Fi tarmog‘ida http:// bilan ochilgan saytga parol yozdi. Parolni kim o‘qiy oladi?',
    encrypted: false,
    honest: true,
    site: 'http://forum.example',
    hint: 'Yo‘l shifrlanmagan. Xabar kimlarning qurilmasidan o‘tishini o‘ylab ko‘ring.',
    lesson: 'http:// da xabar ochiq xatdek ketadi: uni sayt ham, yo‘ldagi tarmoq egasi ham o‘qiydi. Bunday sahifaga parol yozmang.',
  },
  {
    id: 'honest-lock',
    type: 'wire',
    field: 'phishing',
    tries: 2,
    prompt: 'Endi manzil https:// bilan boshlanadi, lekin saytni firibgar ochgan. Malika yozgan parolni kim o‘qiy oladi?',
    encrypted: true,
    honest: false,
    site: 'https://kompaniya-tolov.example',
    hint: 'HTTPS yo‘lni berkitadi. Yo‘lning oxirida kim turganini esa o‘zgartirmaydi.',
    lesson: 'HTTPS yo‘lni himoya qiladi, sayt egasining halolligini emas. Firibgar ham https:// ola oladi, shuning uchun avval manzil egasini tekshiring.',
  },
  {
    id: 'right-tool',
    type: 'tools',
    field: 'data',
    tries: 2,
    prompt: 'Har bir ishga mos vositani tanlang.',
    jobs: [
      { id: 'salary', text: 'Oylik jadvalini yuborish: yo‘lda begona o‘qiy olmasin', answer: 'encrypt' },
      { id: 'order', text: 'Buyruqni aynan direktor tasdiqlaganini isbotlash', answer: 'sign' },
      { id: 'installer', text: 'Nusxalangan arxiv asl nusxa bilan bir xilligini tekshirish', answer: 'hash' },
    ],
    hint: 'Uchta savol bering: yashirish kerakmi, o‘zgarmaganini bilish kerakmi yoki kimdan kelganini isbotlash kerakmi?',
    lesson: 'Shifrlash mazmunni yashiradi, xesh o‘zgarishni ko‘rsatadi, imzo esa kim tasdiqlaganini va matn o‘zgarmaganini isbotlaydi.',
  },
];
