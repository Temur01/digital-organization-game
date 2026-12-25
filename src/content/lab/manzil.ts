import type { LabTask } from '../../lab/run';

export const TRUSTED = 'kompaniya.example';

export interface AddressTask extends LabTask {
  url: string;
}

export const ADDRESS_TASKS: AddressTask[] = [
  {
    id: 'real-sub',
    field: 'phishing',
    tries: 1,
    prompt: 'Kadrlar bo‘limi ariza sahifasini yubordi. Saytning egasi qaysi bo‘lak?',
    url: 'https://hr.kompaniya.example/ariza',
    lesson: '«hr» — kompaniyaning o‘z bo‘limi. Domen egasi uning oldiga istagan so‘zini qo‘ya oladi, shuning uchun egasini «.example» yonidagi nomdan bilamiz.',
  },
  {
    id: 'sub-trick',
    field: 'phishing',
    tries: 1,
    prompt: '«Hisobingizni tasdiqlang» degan xatda shu manzil turibdi.',
    url: 'https://kompaniya.example.hisob-tekshiruv.example/kirish',
    lesson:
      'Tanish nom boshida turgani hech narsani isbotlamaydi. Birinchi «/» belgisigacha bo‘lgan qismning oxiriga qarang: bu yerda egasi hisob-tekshiruv.example.',
  },
  {
    id: 'hyphen-path',
    field: 'phishing',
    tries: 1,
    prompt: 'Buxgalteriyaga hisob-faktura havolasi keldi.',
    url: 'https://kompaniya-tolov.example/kompaniya.example/invoys-204',
    lesson:
      'kompaniya-tolov.example — butunlay boshqa domen, uni istagan odam ro‘yxatdan o‘tkazishi mumkin. «/» dan keyingi tanish nom esa shunchaki papka nomi.',
  },
  {
    id: 'real-path',
    field: 'phishing',
    tries: 1,
    prompt: 'Hamkasbingiz arxivdagi hujjatni ko‘rsatmoqchi.',
    url: 'https://hujjat.kompaniya.example/arxiv/eski-sayt.example/2024',
    lesson: 'Yo‘l ichidagi begona nom saytni begona qilmaydi. «/» dan keyin nima yozilsa ham, sahifani kompaniya.example ochib beradi.',
  },
  {
    id: 'at-swap',
    field: 'phishing',
    tries: 1,
    prompt: 'Telefonga «Portal yangilandi» degan SMS keldi.',
    url: 'https://portal.kompaniya.example@kornpaniya.example/kirish',
    lesson: '«@» dan oldingi hamma narsa — foydalanuvchi nomi, manzil undan keyin boshlanadi. Egasining nomida esa «m» emas, «r» va «n» yonma-yon turibdi.',
  },
  {
    id: 'homoglyph',
    field: 'phishing',
    tries: 1,
    prompt: 'Messenjerda kelgan havola aynan kompaniyanikiga o‘xshaydi. Shoshilmay tekshiring.',
    // Oxirgi harf — kirillcha «а»
    url: 'https://xizmat.kompaniyа.example/parol-yangilash',
    lesson:
      'Oxirgi «а» harfi kirillcha, shuning uchun bu boshqa domen. Ko‘z bilan ajratib bo‘lmaydi: muhim saytlarni xatdagi havoladan emas, o‘zingiz saqlagan xatcho‘pdan oching.',
  },
];

export const BUILDER = {
  before: ['', 'hr.', 'kompaniya.example.', 'kompaniya.example@'],
  owner: ['kompaniya.example', 'kompaniya-tolov.example', 'kornpaniya.example', 'kompaniyа.example', 'fayl-almashuv.example'],
  after: ['/kirish', '/kompaniya.example/kirish'],
} as const;
