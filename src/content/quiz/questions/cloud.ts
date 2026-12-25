import type { QuizQuestion } from '../questions';

export const CLOUD_QUESTIONS: QuizQuestion[] = [
  {
    id: 'cloud-app-consent',
    topic: 'cloud',
    icon: '🧩',
    scenario:
      '«Taqvimni tartibga soluvchi» yangi ilova ish hisobingizga ulanmoqchi. U barcha xatlarni o‘qish, nomingizdan xat yuborish va fayllaringizni ochishga ruxsat so‘rayapti.',
    prompt: 'Nima qilasiz?',
    options: [
      { id: 'a', text: 'Ruxsat beraman: ilova parolimni so‘ramayapti-ku' },
      { id: 'b', text: 'Ruxsat berib, ishim bitgach, parolimni almashtiraman' },
      { id: 'c', text: 'Rad etib, ilova tasdiqlanganmi, IT’dan so‘rayman' },
      { id: 'd', text: 'Ruxsat berib, muhim xatlarni boshqa papkaga ko‘chiraman' },
    ],
    correct: 'c',
    explanation:
      'Bunday ruxsat ilovaga parolsiz kirish yo‘lini beradi va parol almashtirilgandan keyin ham saqlanib qolishi mumkin. Ruxsat berib qo‘ygan bo‘lsangiz, ilovani hisob sozlamalaridagi ulangan ilovalar ro‘yxatidan o‘chirib, IT’ga ayting.',
    source: 'Qo‘shimcha mashq · Ulangan ilovalar ruxsati',
  },
  {
    id: 'cloud-leaver-files',
    topic: 'cloud',
    icon: '📦',
    scenario:
      'Hamkasbingiz juma kuni ishdan ketadi. Bo‘lim har kuni ishlatadigan loyiha fayllari uning korporativ hisobidagi shaxsiy diskda turibdi va o‘sha yerdan hammaga ulashilgan.',
    prompt: 'Fayllar yo‘qolib qolmasligi uchun nima qilish kerak?',
    options: [
      { id: 'a', text: 'Fayllarni bo‘limning umumiy diskiga rasman o‘tkazish' },
      { id: 'b', text: 'Hisobni yana bir yil ochiq qoldirishni so‘rash' },
      { id: 'c', text: 'Hamkasbning login va parolini yozib olib qo‘yish' },
      { id: 'd', text: 'Har kim o‘ziga kerakli fayllarni kompyuteriga ko‘chirib olishi' },
    ],
    correct: 'a',
    explanation:
      'Hisob yopilganda undagi fayllar ham o‘chib ketishi mumkin. Egalikni xodim ketishidan oldin umumiy diskka o‘tkazing: shunda hisobni o‘z vaqtida yopsa bo‘ladi va nusxalar tarqalib ketmaydi.',
    source: 'Qo‘shimcha mashq · Ishdan ketgan xodim fayllari',
  },
  {
    id: 'cloud-wrong-tenant',
    topic: 'cloud',
    icon: '🏢',
    scenario:
      'Bulut xizmatida ikki tashkilotga kirgansiz: o‘zingizniki va hamkorniki. Xodimlar ro‘yxatini yuklayotib, sahifa tepasida hamkor tashkilot nomi turganini ko‘rdingiz.',
    prompt: 'Qanday davom etasiz?',
    options: [
      { id: 'a', text: 'Yuklab, faylni faqat hamkasblarimga ochiq qilaman' },
      { id: 'b', text: 'Yuklab, hamkasblarim ko‘rib bo‘lgach, o‘chirib tashlayman' },
      { id: 'c', text: 'Yuklayveraman: ikkala maydonga ham o‘z hisobim bilan kirganman' },
      { id: 'd', text: 'Yuklashni to‘xtatib, o‘z tashkilotimiz maydoniga o‘taman' },
    ],
    correct: 'd',
    explanation:
      'Hamkor maydonidagi faylni uning administratorlari ko‘rishi mumkin, saqlash muddatini ham hamkor belgilaydi. Yuklashdan oldin tashkilot nomini tekshiring. Fayl allaqachon yuklangan bo‘lsa, uni o‘chirish bilan cheklanmay, xavfsizlik bo‘limiga ayting.',
    source: 'Qo‘shimcha mashq · Bir nechta tashkilot hisobi',
  },
  {
    id: 'cloud-version-history',
    topic: 'cloud',
    icon: '🕓',
    scenario:
      'Noutbukda hujjatlar birin-ketin ochilmaydigan bo‘lib, nomlariga g‘alati kengaytma qo‘shilyapti. Papka bulut bilan sinxronlanadi, u yerda ham xuddi shu ahvol.',
    prompt: 'Fayllarni qutqarish uchun birinchi qadam qaysi?',
    options: [
      { id: 'a', text: 'Sinxronlash tugashini kutib, keyin IT’ga aytish' },
      { id: 'b', text: 'Noutbukni tarmoqdan uzib, IT’ga qo‘ng‘iroq qilish' },
      { id: 'c', text: 'Bulutdagi buzilgan fayllarni o‘chirib, qaytadan yuklash' },
      { id: 'd', text: 'Boshqa kompyuterdan o‘sha papkani ochib, ishni davom ettirish' },
    ],
    correct: 'b',
    explanation:
      'Noutbuk ulangan ekan, shifrlangan fayllar bulutdagilarini ham almashtiraveradi. Avval aloqani uzing. IT zararni to‘xtatgach, fayllarning oldingi versiyalarini bulut tarixidan tiklashi mumkin.',
    source: 'Qo‘shimcha mashq · Versiyalar tarixi',
  },
  {
    id: 'cloud-shared-duty',
    topic: 'cloud',
    icon: '🤝',
    scenario: 'Hamkasbingiz aytdi: «Ma’lumotimiz katta provayderning bulutida turibdi. Xavfsizlikni ham o‘shalar o‘ylasin».',
    prompt: 'Qaysi javob to‘g‘ri?',
    options: [
      { id: 'a', text: 'Provayder o‘z serverini himoya qiladi, ruxsat va parollar bizda' },
      { id: 'b', text: 'Provayder hammasiga, jumladan, parollarimizga ham javob beradi' },
      { id: 'c', text: 'Provayder faqat joy beradi, serverlarini ham biz qo‘riqlaymiz' },
      { id: 'd', text: 'Shartnoma imzolangach, xodimlardan alohida ehtiyotkorlik talab qilinmaydi' },
    ],
    correct: 'a',
    explanation:
      'Provayder bino, server va xizmatning o‘zini himoya qiladi. Kimga ruxsat berish, parol va ikki bosqichli himoya mijoz zimmasida. O‘zingiz ulashgan fayllar kimga ochiqligini vaqti-vaqti bilan ko‘rib turing.',
    source: 'Qo‘shimcha mashq · Mas’uliyat taqsimoti',
  },
  {
    id: 'cloud-folder-inherit',
    topic: 'cloud',
    icon: '🗂️',
    scenario: '«Loyiha» papkasi pudratchi uchun ochilgan. Siz unga ish haqi jadvali bor ichki papka qo‘shmoqchisiz.',
    prompt: 'Jadvalni qayerga joylaysiz?',
    options: [
      { id: 'a', text: 'Shu papkaga, nomiga «maxfiy» deb yozib' },
      { id: 'b', text: 'Shu papkaga, lekin havolasini hech kimga yubormay' },
      { id: 'c', text: 'Pudratchiga ruxsat berilmagan alohida papkaga' },
      { id: 'd', text: 'Shu papkaga, pudratchidan uni ochmaslikni so‘rab' },
    ],
    correct: 'c',
    explanation:
      'Ichki papka odatda ustki papkaning ruxsatlarini meros qilib oladi, shuning uchun pudratchi jadvalni havolasiz ham ko‘radi. Maxfiy faylni alohida joyga qo‘ying va «Kimga ochiq» ro‘yxatini tekshiring.',
    source: 'Qo‘shimcha mashq · Papka ruxsatlari',
  },
  {
    id: 'cloud-stale-links',
    topic: 'cloud',
    icon: '🔗',
    scenario: 'Tanlov olti oy oldin tugagan. Ammo hujjatlarni ochadigan «havolasi bor har kim» havolalari hali ham ishlayapti.',
    prompt: 'Bu havolalarni nima qilasiz?',
    options: [
      { id: 'a', text: 'Tegmayman: havolalarni shuncha vaqtdan keyin hech kim eslamaydi' },
      { id: 'b', text: 'Fayllar nomini o‘zgartiraman, shunda topib bo‘lmaydi' },
      { id: 'c', text: 'Fayllarni arxiv papkasiga ko‘chirib, havolani qoldiraman' },
      { id: 'd', text: 'Bekor qilaman, faqat kerakli odamlarga ruxsat qoldiraman' },
    ],
    correct: 'd',
    explanation:
      'Ochiq havola xat va chatlarda qoladi, uni topgan har kim faylni ochadi. Ish tugashi bilan havolani bekor qiling, yangisini yaratganda esa amal muddatini belgilang.',
    source: 'Qo‘shimcha mashq · Eski ochiq havolalar',
  },
  {
    id: 'cloud-share-notice',
    topic: 'cloud',
    icon: '🔔',
    scenario:
      'Bulut xizmatidan haqiqiy bildirishnoma keldi: notanish odam sizga «Mukofot ro‘yxati» faylini ulashibdi. Fayl ichida bitta havola bor: «Ko‘rish uchun qayta kiring».',
    prompt: 'Qanday yo‘l tutasiz?',
    options: [
      { id: 'a', text: 'Kiraman: bildirishnoma haqiqiy xizmatdan kelgan-ku' },
      { id: 'b', text: 'Havolani ochmay, fayl haqida IT xavfsizlikka xabar beraman' },
      { id: 'c', text: 'Faylni o‘z diskimga nusxalab, havolani o‘sha yerdan ochaman' },
      { id: 'd', text: 'Faylga izoh yozib, egasidan qaysi mukofot haqidaligini so‘rayman' },
    ],
    correct: 'b',
    explanation:
      'Firibgar ham haqiqiy xizmatda fayl yaratib, uni ulasha oladi. Bildirishnoma haqiqiyligi fayl ichidagi havola xavfsizligini bildirmaydi. Kutilmagan fayldagi sahifaga parolingizni yozmang.',
    source: 'Qo‘shimcha mashq · Haqiqiy xizmat orqali fishing',
  },
  {
    id: 'cloud-sync-delete',
    topic: 'cloud',
    icon: '♻️',
    scenario: 'Noutbukda joy ochish uchun sinxronlanadigan papkadan katta faylni o‘chirdingiz. Besh daqiqadan keyin hamkasblar uni topolmayotganini yozdi.',
    prompt: 'Nima qilasiz?',
    options: [
      { id: 'a', text: 'Fayl faqat mening noutbukimdan o‘chgan, deb javob beraman' },
      { id: 'b', text: 'Hamkasblardan eski nusxalarini qaytadan yuklashni so‘rayman' },
      { id: 'c', text: 'Sinxronlashni to‘xtatib, fayl o‘zi qaytishini kutaman' },
      { id: 'd', text: 'Faylni o‘chirganimni aytib, uni bulut savatidan qayta tiklayman' },
    ],
    correct: 'd',
    explanation:
      'Sinxronlanadigan papkada o‘chirish hammaga ta’sir qiladi. Bulut savati fayllarni cheklangan muddat saqlaydi, shuning uchun darhol tiklang. Joy kerak bo‘lsa, «faqat bulutda saqlash» sozlamasidan foydalaning.',
    source: 'Qo‘shimcha mashq · Sinxronlash va o‘chirish',
  },
  {
    id: 'cloud-meeting-record',
    topic: 'cloud',
    icon: '🎥',
    scenario: 'Nomzod bilan onlayn suhbat yozuvi avtomatik saqlandi. Unga taklif qilingan hamma, jumladan, boshqa nomzodlar ham kira oladigan bo‘lib qolibdi.',
    prompt: 'Yozuv bilan nima qilasiz?',
    options: [
      { id: 'a', text: 'Kirishni tanlov hay’ati bilan cheklab, saqlash muddatini belgilayman' },
      { id: 'b', text: 'Havolani tarqatmaslikni so‘rab, hamma qatnashchiga xabar yozaman' },
      { id: 'c', text: 'Yozuvni o‘z telefonimga yuklab olib, bulutdagisini shunday qoldiraman' },
      { id: 'd', text: 'Nomini o‘zgartiraman: nomzod nomi ko‘rinmasa, bemalol turaversin' },
    ],
    correct: 'a',
    explanation:
      'Suhbat yozuvi nomzodning shaxsiy ma’lumoti hisoblanadi. Yozuv yaratilishi bilan kimga ochiqligini tekshiring, keraksiz ruxsatlarni oling va zarurat tugagach, uni o‘chiring. Boshqa nomzod ko‘rib ulgurgan bo‘lsa, mas’ul bo‘limga ayting.',
    source: 'Qo‘shimcha mashq · Majlis yozuvlari',
  },
];
