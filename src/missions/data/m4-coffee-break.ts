import { companyConfig as c } from '../../app/config';
import { NPC_ART } from '../../content/characters';
import type { Mission } from '../../types/models';
import { coffeeRoom } from '../rooms';

const qrDomain = `kofe-${c.domain}`;

export const m4CoffeeBreak: Mission = {
  id: 'm4-coffee-break',
  order: 4,
  title: 'Kofe tanaffusi',
  subtitle: 'Ikki daqiqa — xakerga yetarli vaqt',
  topicLabel: 'Ekran qulfi, QR-fishing va Wi-Fi',
  difficulty: 1,
  minutes: 5,
  facts: [
    'QR kod orqali fishing «quishing» deyiladi: QR ichidagi manzilni skanerlamaguncha ko‘rib bo‘lmaydi.',
    'Win + L (Windows) yoki Ctrl + Cmd + Q (macOS) ekranni bir soniyada qulflaydi.',
  ],
  topics: ['physical', 'phishing'],
  icon: '☕',
  briefing: [
    'Soat 15:30. Choraklik hisobot deyarli tayyor, ko‘zlaringiz esa yumilib ketyapti. Kofe vaqti!',
    'Ofisning kofe burchagida yangi espresso mashinasi qo‘yilibdi, uning tepasida esa yorqin «BEPUL KOFE!» stikeri yopishtirilgan.',
    'Vazifangiz: ish joyini xavfsiz qoldirish, tuzoqqa ilinmasdan kofe tayyorlash va hamkasbingizning iltimosiga to‘g‘ri javob berish.',
  ],
  room: coffeeRoom,
  objectives: [
    { id: 'o-lock', label: 'Ish joyidan ketishdan oldin kompyuterni xavfsiz qoldiring', completeWhen: { all: ['done:m4-d-lock'] } },
    { id: 'o-qr', label: 'Kofe mashinasi tepasidagi QR stikerni tekshiring', completeWhen: { all: ['done:m4-d-qr'] } },
    { id: 'o-coffee', label: 'Kofe tayyorlang ☕', completeWhen: { all: ['coffeeMade'] } },
    { id: 'o-wifi', label: 'Sardorning iltimosiga javob bering', completeWhen: { all: ['done:m4-d-wifi'] } },
  ],
  hotspots: [
    {
      id: 'm4-computer',
      kind: 'computer',
      label: 'Kompyuter',
      ariaLabel: 'Kompyuter — ish joyingiz',
      bounds: { x: 200, y: 236, width: 60, height: 56 },
      interactPoint: { x: 230, y: 378 },
      doneWhen: { all: ['done:m4-d-lock'] },
      action: { type: 'openSim', app: 'inspect', view: 'desk' },
      actionWhenDone: { type: 'dialog', dialogId: 'm4-dlg-desk-done' },
    },
    {
      id: 'm4-qr',
      kind: 'qr',
      label: 'QR stiker',
      ariaLabel: '«Bepul kofe» QR stikerini ko‘rish',
      bounds: { x: 820, y: 25, width: 60, height: 65 },
      interactPoint: { x: 850, y: 290 },
      enabledWhen: { all: ['done:m4-d-lock'] },
      disabledHint: 'Bir daqiqa… kompyuteringiz ochiq qolmadimi? Avval ish joyingizga qayting.',
      doneWhen: { all: ['done:m4-d-qr'] },
      action: { type: 'openSim', app: 'inspect', view: 'sticker' },
      actionWhenDone: { type: 'dialog', dialogId: 'm4-dlg-qr-done' },
    },
    {
      id: 'm4-coffee',
      kind: 'coffee',
      label: 'Kofe mashinasi',
      ariaLabel: 'Kofe mashinasi — kofe tayyorlash',
      bounds: { x: 700, y: 194, width: 56, height: 56 },
      interactPoint: { x: 728, y: 292 },
      enabledWhen: { all: ['done:m4-d-qr'] },
      disabledHint: 'Mashina tepasida g‘alati stiker bor. Avval uni ko‘rib chiqing.',
      doneWhen: { all: ['coffeeMade'] },
      action: { type: 'dialog', dialogId: 'm4-dlg-coffee' },
      actionWhenDone: { type: 'dialog', dialogId: 'm4-dlg-coffee-done' },
    },
    {
      id: 'm4-colleague',
      kind: 'npc',
      label: 'Sardor',
      ariaLabel: 'Hamkasb Sardor bilan gaplashish',
      bounds: { x: 575, y: 252, width: 50, height: 78 },
      interactPoint: { x: 520, y: 352 },
      npc: {
        name: 'Sardor',
        voice: 'male',
        art: NPC_ART.man.art,
        faceX: NPC_ART.man.faceX,
        look: { skin: 0xe2ad84, skinShade: 0xc28d64, hair: 0x1b1b1b, hairStyle: 'short', top: 0x23365e, bottom: 0xc9b089, shoes: 0x4a2c17, accent: 'none' },
      },
      enabledWhen: { all: ['coffeeMade'] },
      disabledHint: 'Sardor telefonda gaplashyapti. Avval kofe tayyorlang ☕',
      doneWhen: { all: ['done:m4-d-wifi'] },
      action: { type: 'dialog', dialogId: 'm4-dlg-colleague' },
      actionWhenDone: { type: 'dialog', dialogId: 'm4-dlg-colleague-done' },
    },
  ],
  dialogs: {
    'm4-dlg-desk-done': {
      id: 'm4-dlg-desk-done',
      lines: [{ speaker: 'player', text: 'Ekran qulflangan 🔒 Qaytganimda parol bilan ochaman.' }],
    },
    'm4-dlg-qr-done': {
      id: 'm4-dlg-qr-done',
      lines: [{ speaker: 'player', text: 'IT xavfsizlik xabardor. Stiker tez orada olib tashlanadi.' }],
    },
    'm4-dlg-coffee': {
      id: 'm4-dlg-coffee',
      lines: [
        { speaker: 'player', text: 'Espresso tugmasini bosaman… Mashina g‘uvillab ishlay boshladi.' },
        { speaker: 'player', text: 'Ana, xushbo‘y kofe tayyor! ☕ Endi ish joyimga qaytaman.' },
      ],
      effectsOnEnd: [{ type: 'setFlag', flag: 'coffeeMade' }],
    },
    'm4-dlg-coffee-done': {
      id: 'm4-dlg-coffee-done',
      lines: [{ speaker: 'player', text: 'Bir finjon yetarli. Ikkinchisi — tushlikdan keyin 😄' }],
    },
    'm4-dlg-colleague': {
      id: 'm4-dlg-colleague',
      lines: [
        { speaker: 'Sardor', text: 'Oo, kofe! Yaxshi vaqtda keldingiz. Menga bir yordam kerak, messenjerga ham yozib qo‘ydim.' },
        { speaker: 'player', text: 'Hozir o‘qiyman.' },
      ],
      thenView: 'request',
    },
    'm4-dlg-colleague-done': {
      id: 'm4-dlg-colleague-done',
      lines: [{ speaker: 'Sardor', text: 'Rahmat! Mehmon Wi-Fi’ga ulandi, taqdimot boshlandi.' }],
    },
  },
  decisions: {
    'm4-d-lock': {
      id: 'm4-d-lock',
      prompt: 'Kofega ketishdan oldin kompyuter bilan nima qilasiz?',
      choices: [
        {
          id: 'leave',
          label: 'Hech narsa — atigi ikki daqiqaga ketyapman',
          outcome: 'critical',
          feedbackTitle: 'Ochiq ekran — ochiq eshik',
          feedback: 'Ikki daqiqa ichida begona odam hisobotni suratga olishi yoki sizning nomingizdan xat yuborishi mumkin.',
          points: 0,
          consequenceId: 'm4-cq-unlocked',
        },
        {
          id: 'monitor-off',
          label: 'Monitorni o‘chirib qo‘yish',
          outcome: 'risky',
          feedbackTitle: 'Kompyuter baribir ochiq',
          feedback: 'Monitorni yoqish bir soniya oladi — tizim esa qulflanmagan, hamma narsa ochiq qoladi.',
          points: 0,
        },
        {
          id: 'minimize',
          label: 'Oynalarni yig‘ishtirib, ish stolini ko‘rsatish',
          outcome: 'risky',
          feedbackTitle: 'Yashirish — himoya emas',
          feedback: 'Oynalar bir bosishda qayta ochiladi. Kompyuter qulflanmaguncha ma’lumot ochiq.',
          points: 0,
        },
        {
          id: 'lock',
          label: 'Win + L bilan ekranni qulflash',
          outcome: 'safe',
          feedbackTitle: 'Bir soniya — to‘liq himoya!',
          feedback: 'Ekran qulflandi. Endi kompyuterga faqat siz kira olasiz. Buni odatga aylantiring.',
          points: 10,
        },
      ],
    },
    'm4-d-qr': {
      id: 'm4-d-qr',
      prompt: '«Bepul kofe» QR stikeri bilan nima qilasiz?',
      choices: [
        {
          id: 'scan-login',
          label: 'Skanerlab, ish login va parolim bilan kirish — bepul kofe!',
          outcome: 'critical',
          feedbackTitle: 'Bu QR-fishing (quishing) edi',
          feedback: 'QR kod sizni kompaniya sahifasiga o‘xshash soxta saytga olib borardi va login-parolingizni o‘g‘irlardi.',
          points: 0,
          consequenceId: 'm4-cq-qr',
        },
        {
          id: 'scan-look',
          label: 'Faqat qiziqish uchun skanerlab, nima chiqishini ko‘rish',
          outcome: 'risky',
          feedbackTitle: 'Qiziqish — xakerning qurolidan biri',
          feedback: 'Notanish QR havolasini ochishning o‘zi xavfli: sahifa telefoningizni kuzatishi yoki zararli fayl taklif qilishi mumkin.',
          points: 0,
        },
        {
          id: 'ignore',
          label: 'E’tibor bermay, shunchaki kofe qilish',
          outcome: 'risky',
          feedbackTitle: 'Siz xavfsizsiz, hamkasblar-chi?',
          feedback: 'Boshqa xodimlar bu tuzoqqa ilinishi mumkin. Shubhali stikerni albatta xabar qiling.',
          points: 0,
        },
        {
          id: 'report',
          label: 'Skanerlamasdan IT xavfsizlikka xabar qilish',
          outcome: 'safe',
          feedbackTitle: 'Zo‘r sezgirlik!',
          feedback: 'IT xavfsizlik stikerni olib tashlaydi va xodimlarni ogohlantiradi. Endi bemalol kofe qilsa bo‘ladi.',
          points: 10,
        },
      ],
    },
    'm4-d-wifi': {
      id: 'm4-d-wifi',
      prompt: 'Sardor mehmoni uchun ichki Wi-Fi parolini so‘ramoqda. Nima qilasiz?',
      choices: [
        {
          id: 'tell',
          label: 'Ichki Wi-Fi parolini aytib yuborish: mehmon bir soatga kelgan, xolos',
          outcome: 'critical',
          feedbackTitle: 'Begona qurilma ichki tarmoqda',
          feedback: 'Mehmon noutbukini hech kim tekshirmagan. Ichki tarmoq parolini faqat kompaniya qurilmalari bilishi kerak.',
          points: 0,
          consequenceId: 'm4-cq-wifi',
        },
        {
          id: 'sticky',
          label: 'Parolni stikerga yozib berish',
          outcome: 'risky',
          feedbackTitle: 'Parol qog‘ozda qoladi',
          feedback: 'Stiker stol ustida qoladi va har kim o‘qiy oladi. Ichki parolni umuman tarqatmaslik kerak.',
          points: 0,
        },
        {
          id: 'hotspot',
          label: 'O‘z telefonimdan hotspot ulab berish',
          outcome: 'risky',
          feedbackTitle: 'Yaxshi niyat, lekin…',
          feedback: 'Shaxsiy tarmoq ham nazoratsiz kanal. Mehmonlar uchun kompaniyaning maxsus yechimi bor.',
          points: 0,
        },
        {
          id: 'guest',
          label: 'Mehmonni qabulxonadagi «Mehmon Wi-Fi» tarmog‘iga yo‘naltirish',
          outcome: 'safe',
          feedbackTitle: 'Aynan shunday!',
          feedback: 'Mehmon tarmog‘i ichki tizimlardan ajratilgan. Mehmon ham ishlaydi, kompaniya ham xavfsiz.',
          points: 10,
        },
      ],
    },
  },
  clues: {
    'm4-c-unlocked': {
      id: 'm4-c-unlocked',
      label: 'Ochiq ekran',
      explanation: 'Ekranda maxfiy hisobot va pochta ochiq — atrofda begona odamlar yuribdi.',
      points: 5,
    },
    'm4-c-free': { id: 'm4-c-free', label: '«Bepul» tuzog‘i', explanation: '«Bepul kofe» evaziga ish login va parolini so‘rash — klassik aldov.', points: 5 },
    'm4-c-domain': { id: 'm4-c-domain', label: 'Begona domen', explanation: `«${qrDomain}» — bu «${c.domain}» emas.`, points: 5 },
    'm4-c-sticker': {
      id: 'm4-c-sticker',
      label: 'Rasmiy bo‘lmagan stiker',
      explanation: 'Mashina brendi ustidan qiyshiq yopishtirilgan, ma’muriyat e’lon qilmagan.',
      points: 5,
    },
    'm4-c-ask': {
      id: 'm4-c-ask',
      label: 'Ichki parol so‘ralmoqda',
      explanation: 'Ichki tarmoq paroli begona qurilma uchun so‘ralmoqda — mehmonlar uchun alohida tarmoq bor.',
      points: 5,
    },
  },
  consequences: {
    'm4-cq-unlocked': {
      id: 'm4-cq-unlocked',
      title: 'Ikki daqiqalik tanaffus',
      steps: [
        { icon: '🚶', text: 'Siz kofe navbatida turgan paytda stolingiz yonidan «kuryer» o‘tdi.' },
        { icon: '📸', text: 'U ochiq ekrandagi choraklik hisobotni telefoniga suratga oldi.' },
        { icon: '📧', text: 'Ketishdan oldin sizning pochtangizdan hamkasblarga zararli havola yubordi.' },
      ],
      prevention: 'Joyingizdan ketayotganda doim ekranni qulflang: Win + L yoki Ctrl + Cmd + Q.',
    },
    'm4-cq-qr': {
      id: 'm4-cq-qr',
      title: 'Bepul kofe qimmatga tushdi',
      steps: [
        { icon: '📱', text: 'QR kod sizni kompaniya portaliga o‘xshash soxta sahifaga olib bordi.' },
        { icon: '🔑', text: 'Kiritilgan login va parol shu zahoti hujumchiga yetib bordi.' },
        { icon: '☕', text: 'Kofe esa… hech qachon bepul bo‘lmagan.' },
      ],
      prevention: 'Notanish QR kodlarni skanerlamang, ayniqsa ular login so‘rasa. Shubhali stikerni IT xavfsizlikka xabar qiling.',
    },
    'm4-cq-wifi': {
      id: 'm4-cq-wifi',
      title: 'Mehmon noutbuki',
      steps: [
        { icon: '💻', text: 'Mehmon noutbuki ichki tarmoqqa ulandi — u hech qachon tekshirilmagan edi.' },
        { icon: '🦠', text: 'Noutbukdagi yashirin dastur tarmoqdagi umumiy papkalarni skanerlay boshladi.' },
        { icon: '🚨', text: 'IT bo‘limi hodisani faqat bir haftadan keyin aniqladi.' },
      ],
      prevention: 'Ichki Wi-Fi parolini hech kimga bermang. Mehmonlarni «Mehmon Wi-Fi» tarmog‘iga yo‘naltiring.',
    },
  },
  sim: {
    inspect: {
        desk: {
          title: 'Ish joyingiz',
          icon: '🖥️',
          decisionId: 'm4-d-lock',
          doneText: 'Ekran qulflandi.',
          blocks: [
            { kind: 'table', heading: 'Kompyuter', head: ['Oyna', 'Holati'], rows: [
              [{ text: 'Musiqa' }, { text: 'Pauzada' }],
              [{ text: 'Choraklik moliyaviy hisobot' }, { text: 'Ochiq, ekran qulflanmagan', clueId: 'm4-c-unlocked' }],
              [{ text: 'Kalendar' }, { text: 'Yig‘ilgan' }],
            ] },
            { kind: 'note', heading: 'Atrofda', lines: [
              [{ text: 'Bugun ofisda kuryer va yangi stajyorlar bor.', clueId: 'm4-c-unlocked' }],
              [{ text: 'Kofe burchagi ikki daqiqalik yo‘l.' }],
            ] },
          ],
        },
        sticker: {
          title: 'Kofe mashinasidagi stiker',
          icon: '☕',
          decisionId: 'm4-d-qr',
          doneText: 'Stiker skanerlanmadi, IT xavfsizlik xabardor.',
          blocks: [
            { kind: 'note', heading: 'Stikerdagi yozuv', lines: [
              [{ text: 'BEPUL KOFE! Buning uchun ish hisobingiz bilan kiring.', clueId: 'm4-c-free' }],
              [{ text: 'Manzil: ' }, { text: `${qrDomain}`, clueId: 'm4-c-domain' }],
              [{ text: 'Aksiya hafta oxirigacha.' }],
            ] },
            { kind: 'table', heading: 'Mashina ko‘rinishi', head: ['Qism', 'Holati'], rows: [
              [{ text: 'Suv idishi' }, { text: 'To‘la' }],
              [{ text: 'Stiker' }, { text: 'Brend yozuvi ustidan qiyshiq yopishtirilgan', clueId: 'm4-c-sticker' }],
              [{ text: 'Finjonlar' }, { text: 'Yuvilgan' }],
            ] },
            { kind: 'note', heading: 'Eslatma', lines: [
              [{ text: `Kompaniyaning rasmiy domeni: ${c.domain}` }],
            ] },
          ],
        },
        request: {
          title: 'Sardorning xabari',
          icon: '💬',
          decisionId: 'm4-d-wifi',
          doneText: 'Mehmon alohida «Mehmon Wi-Fi» tarmog‘iga ulandi.',
          blocks: [
            { kind: 'chat', heading: 'Sardor', lines: [
              [{ text: 'Hamkor kompaniyadan mehmonim keldi, taqdimoti bor.' }],
              [{ text: 'Ichki Wi-Fi parolini yozib yuboring, noutbukini ulab olsin.', clueId: 'm4-c-ask' }],
              [{ text: 'Kofe uchun oldindan rahmat!' }],
            ] },
          ],
        },
    },
  },
  completeWhen: { all: ['done:m4-d-lock', 'done:m4-d-qr', 'coffeeMade', 'done:m4-d-wifi'] },
  lessons: [
    'Joyingizdan ketayotganda ekranni qulflang: Win + L yoki Ctrl + Cmd + Q.',
    'Notanish QR kodni skanerlamang, ayniqsa u login yoki parol so‘rasa.',
    'Shubhali stiker va e’lonlarni IT xavfsizlikka xabar qiling.',
    'Ichki Wi-Fi parolini bermang — mehmonlar uchun mehmon tarmog‘i bor.',
  ],
  unlocks: ['m5-social-media'],
};
