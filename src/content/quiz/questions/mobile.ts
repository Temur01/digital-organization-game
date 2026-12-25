import type { QuizQuestion } from '../questions';

export const MOBILE_QUESTIONS: QuizQuestion[] = [
  {
    id: 'mobile-wedding-apk',
    topic: 'mobile',
    icon: '💌',
    scenario: 'Telegram’da tanishingizdan fayl keldi: «To‘y_taklifnomasi.apk». Ostida «Albatta keling!» deb yozilgan.',
    prompt: 'Nima qilasiz?',
    options: [
      { id: 'a', text: 'Ochaman: faylni notanish odam emas, tanishim yuborgan' },
      { id: 'b', text: 'O‘rnatmay, tanishimga qo‘ng‘iroq qilib, bu haqda aytaman' },
      { id: 'c', text: 'O‘rnataman-u, so‘ragan ruxsatlarining hech birini bermayman' },
      { id: 'd', text: 'Shu chatda «Bu nima?» deb so‘rab, javob kelsa, o‘rnataman' },
    ],
    correct: 'b',
    explanation:
      'APK — taklifnoma emas, dastur. Bunday fayllar ko‘pincha SMS kodlarni o‘g‘irlaydi, tanishingizning hisobi esa buzilgan bo‘lishi mumkin. Chatda firibgar javob beradi, shuning uchun qo‘ng‘iroq qiling va faylni o‘chiring.',
    source: 'Qo‘shimcha mashq · Messenjerdagi APK fayllar',
  },
  {
    id: 'mobile-apk-installed',
    topic: 'mobile',
    icon: '📵',
    scenario:
      'Kecha messenjerdan kelgan «Rasmlar.apk» faylini o‘rnatib, SMS’larni o‘qishga ruxsat bergansiz. Bugun ilova belgisi yo‘qolgan, bankdan esa siz so‘ramagan kodlar kelyapti.',
    prompt: 'Birinchi navbatda nima qilasiz?',
    options: [
      { id: 'a', text: 'Belgisi yo‘qolgan, demak, ilova o‘zi o‘chib ketgan, kutaman' },
      { id: 'b', text: 'Shu telefondan bank ilovasiga kirib, parolimni almashtiraman' },
      { id: 'c', text: 'Kelgan SMS’larni o‘chirib, telefonni qayta yoqib qo‘yaman' },
      { id: 'd', text: 'Telefonni internetdan uzib, boshqasidan bankka telefon qilaman' },
    ],
    correct: 'd',
    explanation:
      'Zararli ilova belgisini yashirib, SMS kodlarni firibgarga yuborishi mumkin. Aloqani uzing, boshqa telefondan bankka qo‘ng‘iroq qilib, kartani bloklating va IT’ga ayting. Parollarni faqat toza qurilmadan almashtiring.',
    source: 'Qo‘shimcha mashq · Zararli APK o‘rnatilgandan keyin',
  },
  {
    id: 'mobile-accessibility',
    topic: 'mobile',
    icon: '♿',
    scenario: '«Batareya tejovchi» ilova «Maxsus imkoniyatlar» (Accessibility) ruxsatini yoqishni so‘rayapti.',
    prompt: 'Bu ruxsat ilovaga aslida qanday imkon beradi?',
    options: [
      { id: 'a', text: 'Ekrandagi hamma narsani o‘qish va o‘rningizga tugma bosish' },
      { id: 'b', text: 'Faqat yozuvlarni kattalashtirish va ovoz chiqarib o‘qish' },
      { id: 'c', text: 'Batareya quvvatini har bir ilova bo‘yicha aniqroq o‘lchash' },
      { id: 'd', text: 'Fonda yopilmasdan ishlash, boshqa ilovalarga tegmasdan' },
    ],
    correct: 'a',
    explanation:
      'Bu ruxsat ko‘rish yoki harakatlanishda qiynaladigan odamlarga yordamchi ilovalar uchun mo‘ljallangan. Zararli ilova u orqali bank oynasini o‘qib, to‘lovni o‘zi tasdiqlashi mumkin. Batareya tejovchiga u kerak emas: rad etib, ilovani o‘chiring.',
    source: 'Qo‘shimcha mashq · Maxsus imkoniyatlar ruxsati',
  },
  {
    id: 'mobile-sim-swap',
    topic: 'mobile',
    icon: '📶',
    scenario:
      'Ofisda telefoningiz birdan «Tarmoq yo‘q» deb ko‘rsatdi, xuddi shu operatordagi hamkasblarda esa aloqa yaxshi. Pochtangizga parolni tiklash haqida siz so‘ramagan xat keldi.',
    prompt: 'Eng to‘g‘ri qadam qaysi?',
    options: [
      { id: 'a', text: 'Ertalabgacha kutish: tarmoq o‘zi tiklanib qolishi mumkin' },
      { id: 'b', text: 'Wi-Fi’ga ulanib, ishni davom ettirish, operatorga keyinroq borish' },
      { id: 'c', text: 'Boshqa telefondan avval operatorga, keyin bankka qo‘ng‘iroq qilish' },
      { id: 'd', text: 'Kelgan xatdagi havola orqali pochta parolini darhol yangilash' },
    ],
    correct: 'c',
    explanation:
      'Raqamingiz boshqa SIM-kartaga o‘tkazilgan bo‘lishi mumkin: endi SMS kodlar firibgarga boradi. Operatordan raqamni bloklashni, bankdan amaliyotlarni to‘xtatishni so‘rang. Keyin muhim hisoblarda SMS o‘rniga autentifikator ilovasini yoqing.',
    source: 'Qo‘shimcha mashq · SIM-kartani almashtirish hujumi',
  },
  {
    id: 'mobile-usb-charging',
    topic: 'mobile',
    icon: '🔋',
    scenario: 'Aeroportdasiz, telefonda 8% quvvat qoldi. Kutish zalida ham oddiy rozetka, ham umumiy USB port bor, adapteringiz yoningizda.',
    prompt: 'Qaysi yo‘l oqilona?',
    options: [
      { id: 'a', text: 'USB portga ulab, chiqqan «Ishonasizmi?» so‘roviga «Ha» deyish' },
      { id: 'b', text: 'Umuman quvvatlamaslik: har qanday umumiy tok manbai xavfli' },
      { id: 'c', text: 'Notanish yo‘lovchining noutbukiga ulab turishni so‘rash' },
      { id: 'd', text: 'O‘z adapterim bilan rozetkadan quvvatlash' },
    ],
    correct: 'd',
    explanation:
      'Umumiy USB port orqali hujum kam uchraydi, lekin undan qochish oson: oddiy rozetkadan ma’lumot o‘tmaydi. Faqat USB port bo‘lsa, telefonni qulflangan holda ulang va ma’lumot uzatish so‘rovini rad eting.',
    source: 'Qo‘shimcha mashq · Umumiy joyda quvvatlash',
  },
  {
    id: 'mobile-outdated',
    topic: 'mobile',
    icon: '📱',
    scenario: 'Ish pochtangiz shaxsiy telefoningizda ham ochiq. Ishlab chiqaruvchi bu modelga xavfsizlik yangilanishlarini uch yil oldin to‘xtatgan.',
    prompt: 'Qaysi qaror to‘g‘ri?',
    options: [
      { id: 'a', text: 'Antivirus o‘rnatish: u tizim yangilanishining o‘rnini bosadi' },
      { id: 'b', text: 'Ish pochtasini yangilanadigan qurilmaga o‘tkazish' },
      { id: 'c', text: 'Telefonni zavod holatiga qaytarib, ish pochtasini qayta ulash' },
      { id: 'd', text: 'Pochtani faqat uydagi Wi-Fi orqali ochib turish' },
    ],
    correct: 'b',
    explanation:
      'Yangilanish to‘xtagach, topilgan yangi zaifliklar ochiq qoladi, antivirus yoki zavod holatiga qaytarish ularni yopmaydi. Ish hisobini eski telefondan chiqaring va IT bilan boshqa qurilma haqida kelishing.',
    source: 'Qo‘shimcha mashq · Yangilanmaydigan telefon',
  },
  {
    id: 'mobile-before-loss',
    topic: 'mobile',
    icon: '🧳',
    scenario: 'Xizmat safariga ish telefonini olib ketyapsiz. U yo‘qolib qolsa ham, ichidagi ma’lumot begonaga ochilmasligi kerak.',
    prompt: 'Yo‘lga chiqishdan oldin qaysi tayyorgarlik foydaliroq?',
    options: [
      { id: 'a', text: 'Topgan odam qo‘ng‘iroq qila olishi uchun qulfni olib qo‘yish' },
      { id: 'b', text: 'Ish fayllarini telefondan xotira kartasiga ko‘chirib qo‘yish' },
      { id: 'c', text: 'Kuchli ekran qulfini va masofadan tozalash imkonini yoqib qo‘yish' },
      { id: 'd', text: 'Ekran rasmiga ismim, lavozimim va ish raqamimni yozib qo‘yish' },
    ],
    correct: 'c',
    explanation:
      'Qulf ma’lumotni begonadan yopadi, masofadan tozalash esa telefon qaytmasa ham fayllarni o‘chirishga imkon beradi. Qulflangan ekranda xabar matni va kodlar ko‘rinmasligini ham sozlang. Xotira kartasini boshqa qurilmada o‘qish mumkin.',
    source: 'Qo‘shimcha mashq · Telefon yo‘qolishiga tayyorgarlik',
  },
  {
    id: 'mobile-location-scope',
    topic: 'mobile',
    icon: '🗺️',
    scenario: 'Notanish shaharda yo‘l topish uchun rasmiy do‘kondan xarita ilovasini o‘rnatdingiz. U joylashuvingizga ruxsat so‘rayapti.',
    prompt: 'Qaysi sozlama eng maqbul?',
    options: [
      { id: 'a', text: 'Faqat ilova ishlatilayotganda' },
      { id: 'b', text: 'Doim, chunki yo‘lni tezroq topadi' },
      { id: 'c', text: 'Doim, faqat aniq bo‘lmagan joylashuv bilan' },
      { id: 'd', text: 'Doim, safardan qaytgach, o‘zi o‘chib ketadi' },
    ],
    correct: 'a',
    explanation:
      'Xaritaga joylashuv haqiqatan kerak, lekin faqat undan foydalanayotganingizda. «Doim» desangiz, ilova qayerda yurganingizni kun bo‘yi kuzatishi mumkin. Ruxsatlarni vaqti-vaqti bilan telefon sozlamalaridan ko‘rib chiqing.',
    source: 'Qo‘shimcha mashq · Ilova ruxsatlari',
  },
  {
    id: 'mobile-photo-autosync',
    topic: 'mobile',
    icon: '🖼️',
    scenario:
      'Shartnoma sahifasini shaxsiy telefoningizda suratga oldingiz. Keyin esladingiz: galereya avtomatik ravishda oilangiz bilan umumiy bulut albomiga yuklanadi.',
    prompt: 'Nima qilasiz?',
    options: [
      { id: 'a', text: 'Faqat telefondagi suratni o‘chiraman, shuning o‘zi yetarli' },
      { id: 'b', text: 'Suratni telefon va albomdan o‘chirib, mas’ul bo‘limga aytaman' },
      { id: 'c', text: 'Oila a’zolarimdan o‘sha suratni ochmaslikni iltimos qilaman' },
      { id: 'd', text: 'Suratni messenjerda o‘zimga yuborib, keyin albomdan olib tashlayman' },
    ],
    correct: 'b',
    explanation:
      'Bitta surat bir necha joyga nusxalangan bo‘lishi mumkin: telefon, albom va ularning savati. Hammasidan o‘chiring va xavfni mas’ul bo‘lim baholasin. Keyingi safar ish hujjati uchun ofis skaneridan foydalaning.',
    source: 'Qo‘shimcha mashq · Suratlarni avtomatik yuklash',
  },
  {
    id: 'mobile-qr-link',
    topic: 'mobile',
    icon: '🔳',
    scenario: 'Kuryer buyurtmani «tasdiqlash» uchun messenjeringizdagi «Qurilma ulash» bo‘limini ochib, planshetidagi QR-kodni skanerlashni so‘rayapti.',
    prompt: 'Qanday javob berasiz?',
    options: [
      { id: 'a', text: 'Skanerlayman: SMS kod so‘ralmayapti, demak, xavf yo‘q' },
      { id: 'b', text: 'Skanerlayman, keyin muhim yozishmalarni o‘chirib qo‘yaman' },
      { id: 'c', text: 'Skanerlayman: planshet yetkazib berish xizmatiniki ekan' },
      { id: 'd', text: 'Rad etaman: bu kod hisobimni uning planshetida ochadi' },
    ],
    correct: 'd',
    explanation:
      '«Qurilma ulash» orqali skanerlangan kod begona qurilmani messenjeringizga kiritadi, parol ham kerak bo‘lmaydi. Skanerlab qo‘ygan bo‘lsangiz, sozlamalardagi qurilmalar ro‘yxatidan notanish seansni darhol yakunlang.',
    source: 'Qo‘shimcha mashq · Messenjerni QR-kod bilan ulash',
  },
];
