import type { QuizQuestion } from '../questions';

export const SUPPLY_QUESTIONS: QuizQuestion[] = [
  {
    id: 'supply-codec-popup',
    topic: 'supply',
    icon: '🎞️',
    scenario: 'Hamkor yuborgan taqdimot sahifasida video ochilmadi. O‘rniga oyna chiqdi: «Kodek yetishmayapti. media-kodek.example dan o‘rnating».',
    prompt: 'Videoni qanday ko‘rasiz?',
    options: [
      { id: 'a', text: 'Kodekni o‘rnataman: videoni ishonchli hamkor yuborgan' },
      { id: 'b', text: 'Kodekni o‘rnatib, video tugagach, darhol o‘chirib tashlayman' },
      { id: 'c', text: 'Oynadagi nomni qidiruvda topib, boshqa saytdan yuklayman' },
      { id: 'd', text: 'O‘rnatmayman, videoni oddiy fayl qilib yuborishni so‘rayman' },
    ],
    correct: 'd',
    explanation:
      'Zamonaviy brauzer oddiy videoni qo‘shimcha dastursiz ochadi. «Kodek yetishmayapti» oynasi zararli dastur tarqatishning eski usuli, hamkorning sayti ham buzilgan bo‘lishi mumkin. Bunday oynani yoping va bu haqda IT’ga ayting.',
    source: 'Qo‘shimcha mashq · Saytdagi o‘rnatish oynasi',
  },
  {
    id: 'supply-extension-sold',
    topic: 'supply',
    icon: '🧷',
    scenario:
      'Ikki yildan beri ishlatayotgan brauzer kengaytmangiz yangilanib, «barcha saytlardagi ma’lumotni o‘qish va o‘zgartirish» ruxsatini so‘radi. Sahifasida egasi almashgani yozilgan.',
    prompt: 'Qanday qaror qabul qilasiz?',
    options: [
      { id: 'a', text: 'Ruxsat beraman: ikki yildan beri hech qanday muammo bo‘lmagan' },
      { id: 'b', text: 'Kengaytmani o‘chirib, muqobilini IT bilan tanlayman' },
      { id: 'c', text: 'Ruxsat beraman, lekin bank saytlarini boshqa oynada ochaman' },
      { id: 'd', text: 'Yangi egasiga xat yozib, javob kelguncha ishlataveraman' },
    ],
    correct: 'b',
    explanation:
      'Mashhur kengaytmalar ba’zan sotib olinadi va yangilanish bilan zararli kod qo‘shiladi. Eski obro‘ yangi egaga o‘tmaydi. Kengaytmalar ro‘yxatini vaqti-vaqti bilan ko‘rib, keraksizini o‘chiring.',
    source: 'Qo‘shimcha mashq · Brauzer kengaytmalari',
  },
  {
    id: 'supply-crack',
    topic: 'supply',
    icon: '🗝️',
    scenario:
      'Ertaga topshiriladigan maket uchun pullik dastur kerak. Hamkasbingiz «bepul faollashtirgich» berdi. Yo‘riqnomasida «avval antivirusni o‘chiring» deyilgan.',
    prompt: 'Qanday yo‘l tutasiz?',
    options: [
      { id: 'a', text: 'Antivirusni besh daqiqaga o‘chirib, keyin yana yoqib qo‘yaman' },
      { id: 'b', text: 'Shaxsiy noutbukimga o‘rnatib, maketni o‘sha yerda tayyorlayman' },
      { id: 'c', text: 'Litsenziya yoki ruxsat etilgan muqobilni IT’dan so‘rayman' },
      { id: 'd', text: 'Yuklab olganlarning izohlari yaxshi bo‘lsa, o‘rnataman' },
    ],
    correct: 'c',
    explanation:
      'Antivirusni o‘chirishni so‘rashning o‘zi ogohlantiruvchi belgi. Bunday dasturlarda parol o‘g‘irlovchi kod ko‘p uchraydi va u shaxsiy noutbukdagi ish hisoblariga ham yetadi. Muddat qisqa bo‘lsa, buni rahbar va IT’ga ochiq ayting.',
    source: 'Qo‘shimcha mashq · Noqonuniy nusxadagi dasturlar',
  },
  {
    id: 'supply-vendor-remote',
    topic: 'supply',
    icon: '🖧',
    scenario: 'Buxgalteriya dasturini yetkazib beruvchi serveringizga doimiy masofaviy kirish so‘rayapti: «Shunda nosozlikni tezroq tuzatamiz».',
    prompt: 'Qaysi shart to‘g‘ri?',
    options: [
      { id: 'a', text: 'Kirish faqat kerak paytda, alohida nomli hisob bilan ochiladi' },
      { id: 'b', text: 'Kirish doim ochiq turadi, chunki xizmat shartnomasi imzolangan' },
      { id: 'c', text: 'Administrator parolini berib, ish tugagach, uni almashtiramiz' },
      { id: 'd', text: 'Doimiy kirish ochiladi, lekin faqat ish kunlari foydalaniladi' },
    ],
    correct: 'a',
    explanation:
      'Hamkorning tizimi buzilsa, doimiy ochiq kirish hujumchini to‘g‘ri sizning serveringizga olib keladi. Kirishni vaqt bilan cheklang, har mutaxassisga alohida hisob va ikki bosqichli himoya bering, bajarilgan ishlar jurnalini saqlang.',
    source: 'Qo‘shimcha mashq · Hamkorning masofaviy kirishi',
  },
  {
    id: 'supply-invoice-mismatch',
    topic: 'supply',
    icon: '🧾',
    scenario:
      'Hamkor bilan davom etayotgan yozishmada navbatdagi hisob-faktura keldi. Summa to‘g‘ri, lekin bank hisob raqami shartnomadagidan farq qiladi. Xatda bu haqda hech narsa yozilmagan.',
    prompt: 'To‘lovni nima qilasiz?',
    options: [
      { id: 'a', text: 'To‘layman: xat begona odamdan emas, eski yozishma ichida kelgan' },
      { id: 'b', text: 'Shu xatning o‘ziga «Raqam to‘g‘rimi?» deb javob yozaman' },
      { id: 'c', text: 'To‘xtatib, shartnomadagi telefon raqamiga qo‘ng‘iroq qilaman' },
      { id: 'd', text: 'Summa to‘g‘ri, shuning uchun to‘lab, farqini keyin aniqlayman' },
    ],
    correct: 'c',
    explanation:
      'Hamkorning pochtasi buzilsa, firibgar haqiqiy yozishma ichidan yozadi va javobingizni ham o‘zi o‘qiydi. Rekvizitni har safar shartnoma bilan solishtiring, farqni avvaldan ma’lum telefon orqali aniqlang.',
    source: 'Qo‘shimcha mashq · Hisob-fakturadagi farq',
  },
  {
    id: 'supply-dev-package',
    topic: 'supply',
    icon: '📚',
    scenario:
      'Dasturchi hamkasbingiz AI maslahat bergan tayyor kod paketini o‘rnatmoqchi. Nomi mashhur paketnikiga juda o‘xshaydi, lekin u bir hafta oldin chiqqan.',
    prompt: 'Unga nimani maslahat berasiz?',
    options: [
      { id: 'a', text: 'Nomini asl loyiha hujjatlari bilan solishtirishni' },
      { id: 'b', text: 'O‘rnatib ko‘rishni: testlar o‘tsa, paket xavfsiz' },
      { id: 'c', text: 'Boshqa AI’dan ham so‘rashni: u tasdiqlasa, o‘rnatish mumkin' },
      { id: 'd', text: 'Avval o‘z noutbukida, keyin serverda o‘rnatishni' },
    ],
    correct: 'a',
    explanation:
      'Hujumchilar mashhur nomga o‘xshash yoki AI o‘ylab topadigan nomli paketlarni oldindan joylab qo‘yadi. Zararli kod o‘rnatish paytidayoq ishga tushishi mumkin, testlar buni ko‘rsatmaydi. Nom, muallif va tarixni o‘rnatishdan oldin tekshiring.',
    source: 'Qo‘shimcha mashq · Ochiq kodli paketlar',
  },
  {
    id: 'supply-contractor-account',
    topic: 'supply',
    icon: '👷',
    scenario: 'Pudratchi ishni o‘tgan oy topshirgan, lekin hisobi hali faol. U «Savol chiqsa, kerak bo‘lar» deb, hisobni qoldirishni so‘rayapti.',
    prompt: 'Qaysi qaror to‘g‘ri?',
    options: [
      { id: 'a', text: 'Hisobni qoldirib, parolini murakkabroq qilib qo‘yamiz' },
      { id: 'b', text: 'Hisobni yopib, zarurat bo‘lsa, muddatli kirish ochamiz' },
      { id: 'c', text: 'Hisobni nomini o‘zgartirib, keyingi pudratchiga beramiz' },
      { id: 'd', text: 'Faqat o‘qish huquqini qoldiramiz, muddat belgilash shart emas' },
    ],
    correct: 'b',
    explanation:
      'Hech kim kuzatmaydigan hisob buzilsa, buni uzoq vaqt sezmay qolish mumkin. Pudratchi hisobiga boshidanoq tugash sanasini qo‘ying, har kishiga alohida hisob oching va ish topshirilgan kuni yoping.',
    source: 'Qo‘shimcha mashq · Pudratchi hisoblari',
  },
  {
    id: 'supply-vendor-breach',
    topic: 'supply',
    icon: '📰',
    scenario:
      'Siz ishlatadigan xizmat xabar tarqatdi: ularning tizimi buzilgan, mijozlar paroli sizib chiqqan bo‘lishi mumkin. Shu parolni boshqa ish tizimida ham ishlatasiz.',
    prompt: 'Nima qilasiz?',
    options: [
      { id: 'a', text: 'Xizmat tekshiruvini tugatib, yakuniy hisobot berguncha kutaman' },
      { id: 'b', text: 'Faqat buzilgan xizmatdagi parolni almashtiraman, boshqasiga tegmayman' },
      { id: 'c', text: 'Kelgan xatdagi «Parolni tiklash» tugmasini bosib, almashtiraman' },
      { id: 'd', text: 'Ikkala tizimda ham parolni almashtirib, har xil qilib qo‘yaman' },
    ],
    correct: 'd',
    explanation:
      'Sizib chiqqan parol boshqa tizimlarda ham sinab ko‘riladi. Har ikki parolni saytni o‘zingiz ochib almashtiring: bunday xabarlar ortidan soxta «tiklash» xatlari ham tarqaladi. IT’ga ham xabar bering.',
    source: 'Qo‘shimcha mashq · Hamkor tizimining buzilishi',
  },
  {
    id: 'supply-camera-default',
    topic: 'supply',
    icon: '📹',
    scenario: 'Pudratchi yo‘lakka kameralar o‘rnatdi. Topshirish paytida ma’lum bo‘ldi: hammasida zavod paroli turibdi va ularni internetdan ochsa bo‘ladi.',
    prompt: 'Hujjatni imzolashdan oldin nima qilasiz?',
    options: [
      { id: 'a', text: 'Imzolayman: kameralar ishlayapti, tasvir ham tiniq' },
      { id: 'b', text: 'Parol almashtirilib, tashqi kirish yopilishini talab qilaman' },
      { id: 'c', text: 'Imzolab, sozlamalarni keyin o‘zimiz to‘g‘rilashni rejalashtiraman' },
      { id: 'd', text: 'Pudratchi masofadan xizmat ko‘rsatishi uchun shunday qoldiraman' },
    ],
    correct: 'b',
    explanation:
      'Zavod parolli kameralarni internetdan avtomatik dasturlar topadi. Xavfsiz sozlash topshirish shartining bir qismi bo‘lsin: yangi parol, yangilangan dastur, alohida tarmoq va yopiq tashqi kirish.',
    source: 'Qo‘shimcha mashq · Yangi uskunani qabul qilish',
  },
  {
    id: 'supply-test-data',
    topic: 'supply',
    icon: '🧪',
    scenario: 'Yangi dastur yetkazib beruvchisi sinov uchun mijozlar bazasining to‘liq nusxasini so‘rayapti. Maxfiylik shartnomasi imzolangan.',
    prompt: 'Nima berasiz?',
    options: [
      { id: 'a', text: 'Bazaning to‘liq nusxasi, chunki shartnoma imzolangan' },
      { id: 'b', text: 'Familiyalar olib tashlangan, qolgan ustunlari to‘liq baza' },
      { id: 'c', text: 'Uydirma ism va raqamlardan tuzilgan kichik namuna jadval' },
      { id: 'd', text: 'Parol qo‘yilgan arxivdagi to‘liq baza va alohida yuborilgan parol' },
    ],
    correct: 'c',
    explanation:
      'Shartnoma javobgarlikni belgilaydi, lekin sizib chiqqan ma’lumotni qaytarmaydi. Familiyasiz bazada ham telefon va manzil odamni aniqlaydi. Sinov uchun uydirma ma’lumot yetadi, kerak bo‘lsa, uni IT tayyorlab beradi.',
    source: 'Qo‘shimcha mashq · Sinov ma’lumotlari',
  },
];
