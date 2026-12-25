import type { QuizQuestion } from '../questions';

export const INCIDENT_QUESTIONS: QuizQuestion[] = [
  {
    id: 'inc-entered-password',
    topic: 'incident',
    icon: '🎣',
    scenario: 'Xatdagi havolani bosib, ish parolingizni yozdingiz. Shundan keyin bo‘m-bo‘sh sahifa ochildi va sayt soxta ekanini tushundingiz.',
    prompt: 'Birinchi navbatda nima qilasiz?',
    options: [
      { id: 'a', text: 'Antivirusni ishga tushiraman, hech narsa topmasa, ishim tugadi' },
      { id: 'b', text: 'IT’ga qo‘ng‘iroq qilib, parolni toza qurilmadan almashtiraman' },
      { id: 'c', text: 'Hisobimni bir-ikki kun kuzataman, g‘alati narsa chiqsa, aytaman' },
      { id: 'd', text: 'Xat va brauzer tarixini o‘chirib, keyingi safar ehtiyot bo‘laman' },
    ],
    correct: 'b',
    explanation:
      'O‘g‘irlangan paroldan bir necha daqiqada foydalanishlari mumkin, antivirus esa buni ko‘rmaydi. Parolni almashtiring, ochiq seanslarni yakunlang va ikki bosqichli himoyani tekshiring. Xatni o‘chirmang: u IT’ga dalil bo‘ladi.',
    source: 'Qo‘shimcha mashq · Havola bosilgandan keyin',
  },
  {
    id: 'inc-ransom-screen',
    topic: 'incident',
    icon: '🧨',
    scenario: 'Ekranda «Fayllaringiz shifrlandi» degan yozuv chiqdi, diskdagi fayllar nomi ham o‘zgaryapti.',
    prompt: 'Kompyuter bilan nima qilasiz?',
    options: [
      { id: 'a', text: 'Tizimni o‘zim qayta o‘rnatib, ishni noldan boshlayman' },
      { id: 'b', text: 'Qolgan muhim fayllarni tezda fleshkaga ko‘chirib olaman' },
      { id: 'c', text: 'Yozuvni yopib, kompyuterni bir necha marta qayta yoqaman' },
      { id: 'd', text: 'Tarmoqdan uzaman, o‘chirmay turib, IT’ga qo‘ng‘iroq qilaman' },
    ],
    correct: 'd',
    explanation:
      'Tarmoqdan uzish zararning boshqa kompyuterlarga o‘tishini to‘xtatishga yordam beradi. Yoqiq kompyuter xotirasida tekshiruvga kerakli izlar qoladi, shuning uchun uni o‘chirish yoki o‘chirmaslikni IT hal qilsin. Tarmoqdan uza olmasangiz, buni qo‘ng‘iroqda darhol ayting.',
    source: 'Qo‘shimcha mashq · Tovlamachi dastur: ilk daqiqalar',
  },
  {
    id: 'inc-whom-first',
    topic: 'incident',
    icon: '☎️',
    scenario: 'Juma, soat 19:00. Pochtangizdan hamkorlarga siz yozmagan xatlar ketayotganini ko‘rdingiz. Rahbaringiz ta’tilda.',
    prompt: 'Kimga va qanday xabar berasiz?',
    options: [
      { id: 'a', text: 'IT xavfsizlik navbatchisiga telefon orqali' },
      { id: 'b', text: 'Shu pochtamdan IT bo‘limiga batafsil xat yozib' },
      { id: 'c', text: 'Rahbarimga ta’tildan qaytgan kuni, shaxsan o‘ziga' },
      { id: 'd', text: 'Umumiy chatda, boshqalarda ham shundaymi, deb so‘rab' },
    ],
    correct: 'a',
    explanation:
      'Buzilgan pochtadagi xatni hujumchi o‘qishi yoki o‘chirib tashlashi mumkin, shuning uchun boshqa kanal — telefon kerak. Navbatchi raqamini oldindan telefoningizga saqlab qo‘ying. Rahbarga ham xabar bering, lekin uni kutib o‘tirmang.',
    source: 'Qo‘shimcha mashq · Kimga xabar berish',
  },
  {
    id: 'inc-keep-evidence',
    topic: 'incident',
    icon: '🧾',
    scenario: 'Shubhali xat haqida xabar berdingiz. IT xavfsizlik tekshirish uchun xatning o‘zini so‘rayapti.',
    prompt: 'Uni qanday yuborasiz?',
    options: [
      { id: 'a', text: 'Matnini nusxalab, messenjer orqali' },
      { id: 'b', text: 'Ekran suratini olib, xatning o‘zini o‘chirib' },
      { id: 'c', text: 'Asl xatni ilova qilib, qutimdan o‘chirmay' },
      { id: 'd', text: 'Havolasini ochib, chiqqan sahifa surati bilan birga' },
    ],
    correct: 'c',
    explanation:
      'Asl xatda yuboruvchi serveri va yo‘li haqida yashirin texnik ma’lumot bor, matn yoki suratda u yo‘qoladi. Xatni pochtadagi xabar berish tugmasi bilan yoki ilova qilib yuboring, havolani esa ochmang.',
    source: 'Qo‘shimcha mashq · Dalilni saqlash',
  },
  {
    id: 'inc-leader-response',
    topic: 'incident',
    icon: '🫱',
    scenario: 'Siz bo‘lim boshlig‘isiz. Xodimingiz xijolat bo‘lib, zararli faylni ochib qo‘yganini aytdi.',
    prompt: 'Eng foydali javob qaysi?',
    options: [
      { id: 'a', text: '«Aytganing yaxshi bo‘ldi», deb IT’ni birga chaqirish' },
      { id: 'b', text: '«Avval tushuntirish xati yoz, keyin IT’ga aytamiz», deyish' },
      { id: 'c', text: 'Yig‘ilishda ismini aytib, boshqalarga saboq qilish' },
      { id: 'd', text: '«Hechqisi yo‘q, o‘zimiz hal qilamiz», deb yozib qo‘ymaslik' },
    ],
    correct: 'a',
    explanation:
      'Uyaltirilgan xodim keyingi safar jim turadi, hujumchi esa vaqt yutadi. Avval xabar uchun rahmat ayting, zararni to‘xtating, sabablarni keyin tinch sharoitda ko‘rib chiqing. Voqeani yashirmang: u boshqa bo‘limlarga ham tegishli bo‘lishi mumkin.',
    source: 'Qo‘shimcha mashq · Ayblamasdan xabar berish',
  },
  {
    id: 'inc-journalist',
    topic: 'incident',
    icon: '🎙️',
    scenario: 'Jurnalist qo‘ng‘iroq qildi: «Mijozlaringiz ma’lumoti sizib chiqqani rostmi? Bir og‘iz gap yetadi». Siz ichki tekshiruv ketayotganini bilasiz.',
    prompt: 'Nima deysiz?',
    options: [
      { id: 'a', text: '«Hech narsa bo‘lmagan», deb gapni qisqa qilaman' },
      { id: 'b', text: 'Ismimni yozmaslik sharti bilan bilganimni aytaman' },
      { id: 'c', text: '«Tekshiruv ketyapti, keyinroq qo‘ng‘iroq qiling», deyman' },
      { id: 'd', text: 'Izoh bermay, matbuot xizmatining raqamini aytaman' },
    ],
    correct: 'd',
    explanation:
      'Tekshiruv borligini aytishning o‘zi ham xabarga aylanadi, shoshilinch rad javobi esa keyin yolg‘on bo‘lib chiqishi mumkin. Bunday savollarga bitta mas’ul javob bersin. Qo‘ng‘iroq haqida matbuot xizmatini ogohlantiring, ijtimoiy tarmoqda ham yozmang.',
    source: 'Qo‘shimcha mashq · Matbuot va ijtimoiy tarmoqlar',
  },
  {
    id: 'inc-recall-email',
    topic: 'incident',
    icon: '↩️',
    scenario: 'Mijozlar jadvalini adashib tashqi manzillarga ham yubordingiz. «Xatni qaytarib olish» tugmasini bosdingiz, dastur «So‘rov yuborildi» deb yozdi.',
    prompt: 'Qaysi xulosa to‘g‘ri?',
    options: [
      { id: 'a', text: 'Xat hammadan o‘chdi, endi xavotirga o‘rin yo‘q' },
      { id: 'b', text: 'So‘rovni yana bir marta yuborsam, albatta o‘chadi' },
      { id: 'c', text: 'Jadval o‘qilgan bo‘lishi mumkin, baribir xabar beraman' },
      { id: 'd', text: 'Tashqi manzillardan o‘chdi, ichkidagilarni tekshirish kerak' },
    ],
    correct: 'c',
    explanation:
      'Qaytarib olish odatda faqat bitta tashkilot ichida va xat hali ochilmagan bo‘lsa ishlaydi. Tashqi manzilda xat qolaveradi. Kimga nima ketganini yozib, darhol mas’ul bo‘limga ayting: keyingi choralarni ular belgilaydi.',
    source: 'Qo‘shimcha mashq · Xatni qaytarib olish',
  },
  {
    id: 'inc-restore-backup',
    topic: 'incident',
    icon: '💽',
    scenario: 'Hisobot serveri zararlangan. Tekshiruv hujumchi chorshanba kuni kirganini ko‘rsatdi. Zaxira nusxa har kuni tunda olinadi, bugun juma.',
    prompt: 'Qaysi nusxadan va qayerga tiklash to‘g‘ri?',
    options: [
      { id: 'a', text: 'Payshanba nusxasidan, chunki u eng yangisi' },
      { id: 'b', text: 'Seshanba nusxasidan, tozalangan serverga' },
      { id: 'c', text: 'Payshanba nusxasidan, eski tizimning ustiga yozib' },
      { id: 'd', text: 'Seshanba nusxasidan, serverni tozalamasdan turib' },
    ],
    correct: 'b',
    explanation:
      'Chorshanba va undan keyingi nusxalarda hujumchi qoldirgan dastur ham bo‘lishi mumkin, tozalanmagan server esa qayta zararlanadi. Avval server tozalanadi va zaiflik yopiladi, keyin hujumdan oldingi nusxa tekshirib tiklanadi. Yangi ma’lumotlar alohida ko‘rib qo‘shiladi.',
    source: 'Qo‘shimcha mashq · Zaxiradan tiklash',
  },
  {
    id: 'inc-password-order',
    topic: 'incident',
    icon: '🔑',
    scenario: 'Noutbukingizdan parol o‘g‘irlovchi dastur topildi. Brauzerda o‘ntacha xizmatning paroli saqlangan edi.',
    prompt: 'Parollarni qanday tartibda almashtirasiz?',
    options: [
      { id: 'a', text: 'Shu noutbukdan: avval bank, keyin pochta va boshqalar' },
      { id: 'b', text: 'Toza qurilmadan: avval kichik xizmatlar, oxirida pochta va bank' },
      { id: 'c', text: 'Shu noutbukdan: hammasiga bir xil yangi, uzun parol qo‘yib' },
      { id: 'd', text: 'Toza qurilmadan: avval pochta, keyin bank va boshqalar' },
    ],
    correct: 'd',
    explanation:
      'Pochta — asosiy kalit: qolgan parollar u orqali tiklanadi, shuning uchun u birinchi. Zararlangan noutbukda yozilgan yangi parol ham o‘g‘irlanadi. Har hisobda «barcha qurilmalardan chiqish»ni bosing; pul xavf ostida bo‘lsa, bankka darhol qo‘ng‘iroq qiling.',
    source: 'Qo‘shimcha mashq · Parollarni almashtirish tartibi',
  },
  {
    id: 'inc-false-alarm',
    topic: 'incident',
    icon: '🚨',
    scenario:
      'O‘tgan hafta shubhali xat haqida xabar berdingiz, tekshiruvda u xavfsiz chiqdi. Bugun yana g‘alati xat keldi, lekin yana adashishdan xijolatdasiz.',
    prompt: 'Qanday yo‘l tutasiz?',
    options: [
      { id: 'a', text: 'Hamkasblardan so‘rayman, ko‘pchilik shubhalansa, aytaman' },
      { id: 'b', text: 'Yana xabar beraman: xavfli yoki yo‘qligini mutaxassis aniqlaydi' },
      { id: 'c', text: 'Havolani o‘zim ochib ko‘raman, xavfli chiqsa, xabar beraman' },
      { id: 'd', text: 'Bu safar kutaman, xat takrorlansa, ikkalasini birga yuboraman' },
    ],
    correct: 'b',
    explanation:
      'Xavfsiz xatni tekshirish bir necha daqiqa oladi, o‘tkazib yuborilgan hujum esa ancha qimmatga tushadi. Bitta xabaringiz shu xatni olgan boshqa hamkasblarni ham asraydi. Shubhangizga nima sabab bo‘lganini bir jumlada yozing.',
    source: 'Qo‘shimcha mashq · Yolg‘on xavotir',
  },
];
