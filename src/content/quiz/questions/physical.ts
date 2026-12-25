import type { QuizQuestion } from '../questions';

export const PHYSICAL_QUESTIONS: QuizQuestion[] = [
  {
    id: 'phys-old-badge',
    topic: 'physical',
    icon: '🪪',
    scenario: 'Yo‘lakda yolg‘iz yurgan odamni ko‘rdingiz. Bo‘ynidagi mehmon kartasida kechagi sana turibdi.',
    prompt: 'Qanday yo‘l tutasiz?',
    options: [
      { id: 'a', text: 'Kimni izlayotganini so‘rab, qabulxonaga kuzatib boraman' },
      { id: 'b', text: 'Kartasi bor, demak, tekshiruvdan o‘tgan, ishimni qilaveraman' },
      { id: 'c', text: 'Suratga olib, «Kim bu?» deb umumiy chatga tashlayman' },
      { id: 'd', text: 'Kartasini olib qo‘yib, binodan chiqib ketishini talab qilaman' },
    ],
    correct: 'a',
    explanation:
      'Mehmon kartasi faqat o‘z kunida va kuzatuvchi bilan amal qiladi. Xushmuomala savol ko‘p narsani oydinlashtiradi: haqiqiy mehmonga yordam bo‘ladi, begona esa e’tibordan chetda qolmaydi. Odam bosh tortsa, tortishmay, qo‘riqlash xizmatini chaqiring.',
    source: 'Qo‘shimcha mashq · Mehmon kartalari',
  },
  {
    id: 'phys-whiteboard',
    topic: 'physical',
    icon: '🖍️',
    scenario: 'Majlisdan keyin doskada tarmoq sxemasi va shartnoma summalari qoldi. O‘n daqiqadan keyin bu xonaga tashqi hamkorlar kiradi.',
    prompt: 'Xonadan chiqishdan oldin nima qilasiz?',
    options: [
      { id: 'a', text: 'Doskaga «O‘chirilmasin» deb yozib, shundayligicha qoldiraman' },
      { id: 'b', text: 'Doskani devorga qaratib qo‘yaman, mehmonlar unga tegmaydi' },
      { id: 'c', text: 'Kerakli yozuvlarni ish papkasiga saqlab, doskani artib chiqaman' },
      { id: 'd', text: 'Hamkorlar ketgach qaytib kelib, doskani o‘zim artaman' },
    ],
    correct: 'c',
    explanation:
      'Doskadagi yozuvni bir necha soniyada suratga olish mumkin. Kerakli qismini ish papkasiga saqlang va har majlisdan keyin doskani arting. Stoldagi qoralama varaqlarni ham yig‘ishtiring.',
    source: 'Qo‘shimcha mashq · Majlis xonasidagi doska',
  },
  {
    id: 'phys-paper-jam',
    topic: 'physical',
    icon: '🖨️',
    scenario: 'Umumiy printerda ish haqi qaydnomasini chiqaryapsiz. Qog‘oz tiqilib, 12 sahifadan 5 tasi chiqdi. Majlisingiz esa boshlanyapti.',
    prompt: 'Ketishdan oldin nima qilasiz?',
    options: [
      { id: 'a', text: 'Printerni o‘chirib qo‘yaman, qolganini keyin chiqarib olaman' },
      { id: 'b', text: 'Bosma navbatini bekor qilib, chiqqan sahifalarni o‘zim bilan olaman' },
      { id: 'c', text: 'Boshqa printerda qayta chiqarib, bu yerdagisini keyin olaman' },
      { id: 'd', text: 'Yonimdagi hamkasbimdan varaqlarga qarab turishni so‘rayman' },
    ],
    correct: 'b',
    explanation:
      'Tiqilgan qog‘oz olinishi bilan printer qolgan sahifalarni xotirasidan chiqaradi va ular lotokda yotib qoladi. Shuning uchun navbatni bekor qiling. Imkon bo‘lsa, faqat karta yoki PIN-kod bilan chiqaradigan bosma rejimini yoqing.',
    source: 'Qo‘shimcha mashq · Printerdagi hujjatlar',
  },
  {
    id: 'phys-clean-desk',
    topic: 'physical',
    icon: '🗄️',
    scenario: 'Ish kuni tugadi. Stolingizda imzolangan shartnomalar va elektron imzo kaliti turibdi. Kechqurun xonaga tozalovchilar kiradi.',
    prompt: 'Ketishdan oldin nima qilasiz?',
    options: [
      { id: 'a', text: 'Hujjatlarni teskari o‘girib, ustiga papka qo‘yib ketaman' },
      { id: 'b', text: 'Xona eshigini qulflab ketaman, kalit baribir qorovulda turadi' },
      { id: 'c', text: 'Kalitni sumkamga solaman, shartnomalar stolda qolaveradi' },
      { id: 'd', text: 'Hujjatlarni ham, kalitni ham qulflanadigan tortmaga solaman' },
    ],
    correct: 'd',
    explanation:
      'Xonaga siz yo‘qligingizda boshqalar kirsa, eshik qulfi hujjatni himoya qilmaydi. Hujjat va kalitni qulflab qo‘yish bir daqiqa oladi. Elektron imzo kalitini PIN-kodi yozilgan qog‘oz bilan birga saqlamang.',
    source: 'Qo‘shimcha mashq · Toza stol qoidasi',
  },
  {
    id: 'phys-shoulder-surf',
    topic: 'physical',
    icon: '🚄',
    scenario: 'Poyezdda mijozlar jadvali ustida ishlayapsiz. Yoningizdagi yo‘lovchi ekraningizga ko‘z tashlab qo‘yyapti.',
    prompt: 'Eng ma’qul yo‘l qaysi?',
    options: [
      { id: 'a', text: 'Shriftni kichraytirib, jadval ustida ishlayverish' },
      { id: 'b', text: 'Jadvalni yopib, ochiq ma’lumotli ishga o‘tish' },
      { id: 'c', text: 'Ekran yorug‘ligini pasaytirib, ishni tezroq tugatish' },
      { id: 'd', text: 'Jadvalni telefonda ochib, o‘sha yerda davom ettirish' },
    ],
    correct: 'b',
    explanation:
      'Kichik shrift yoki xira ekran suratga olishga to‘sqinlik qilmaydi. Yo‘lda maxfiy bo‘lmagan ishni bajaring. Tez-tez safar qilsangiz, IT’dan ekranni yon tomondan ko‘rsatmaydigan himoya plyonkasini so‘rang.',
    source: 'Qo‘shimcha mashq · Transportda ishlash',
  },
  {
    id: 'phys-courier-sign',
    topic: 'physical',
    icon: '✉️',
    scenario: 'Kuryer moliya bo‘limi xodimiga «Shaxsan topshirilsin» deb yozilgan konvert keltirdi. Xodim joyida yo‘q, kuryer sizdan imzo so‘rayapti.',
    prompt: 'Nima qilasiz?',
    options: [
      { id: 'a', text: 'Imzo qo‘yib, konvertni xodimning stoliga qoldiraman' },
      { id: 'b', text: 'Konvertni ochib ko‘raman, shoshilinch bo‘lsa, o‘zim yetkazaman' },
      { id: 'c', text: 'Kuryerga xona raqamini aytaman, konvertni o‘zi qoldirib keladi' },
      { id: 'd', text: 'Kuryerni qabulxonaga yo‘llayman, xat o‘sha yerda qayd etiladi' },
    ],
    correct: 'd',
    explanation:
      'Stolda qolgan konvert yo‘qolsa, uni kim olganini aniqlab bo‘lmaydi, kuryer esa bino ichida kuzatuvsiz yurmasligi kerak. Pochtani qabulxonada qayd ettiring va oluvchiga xabar bering.',
    source: 'Qo‘shimcha mashq · Kuryer va yozishmalar',
  },
  {
    id: 'phys-server-door',
    topic: 'physical',
    icon: '🚪',
    scenario: 'Server xonasining eshigi quti bilan tirab ochib qo‘yilgan, ichkari juda issiq, hech kim ko‘rinmaydi.',
    prompt: 'Eng to‘g‘ri harakat qaysi?',
    options: [
      { id: 'a', text: 'Issiqda uskuna buzilmasligi uchun shundayligicha qoldirish' },
      { id: 'b', text: 'Qutini olib, eshikni yopish va ishga qaytish' },
      { id: 'c', text: 'Eshik yonida qolib, mas’ul xodimga qo‘ng‘iroq qilish' },
      { id: 'd', text: 'Ichkariga kirib, konditsionerni o‘zim sozlab ko‘rish' },
    ],
    correct: 'c',
    explanation:
      'Bu yerda ikkita muammo bor: nazoratsiz eshik va qizib ketayotgan uskuna. Eshikni shunchaki yopsangiz, serverlar o‘chib qolishi mumkin. Mas’ul kelguncha qarab turing va eshikni kim ochiq qoldirganini u aniqlasin.',
    source: 'Qo‘shimcha mashq · Server xonasi',
  },
  {
    id: 'phys-shredder',
    topic: 'physical',
    icon: '✂️',
    scenario: 'Fuqarolarning pasport nusxalari xira chiqib, yaroqsiz bo‘ldi. Shreder esa buzilgan.',
    prompt: 'Bu varaqlarni nima qilasiz?',
    options: [
      { id: 'a', text: 'Shreder tuzalguncha qulflanadigan joyda saqlayman' },
      { id: 'b', text: 'Ikkiga yirtib, ikki xil axlat qutisiga tashlayman' },
      { id: 'c', text: 'Orqa tomonini qoralama qog‘oz sifatida ishlataman' },
      { id: 'd', text: '«Makulatura» deb yozilgan qutiga solib, yo‘lakka qo‘yaman' },
    ],
    correct: 'a',
    explanation:
      'Xira nusxada ham ism va pasport raqami o‘qilishi mumkin, yirtilgan varaqni esa yig‘ib olish oson. Varaqlarni qulflab saqlang yoki boshqa bo‘limdagi shrederda o‘zingiz maydalang.',
    source: 'Qo‘shimcha mashq · Qog‘oz hujjatni yo‘q qilish',
  },
  {
    id: 'phys-lost-badge',
    topic: 'physical',
    icon: '🔖',
    scenario: 'Juma kuni kechqurun kirish kartangiz yo‘qligini payqadingiz. Balki uydadir, balki avtobusda tushib qolgandir.',
    prompt: 'Nima qilasiz?',
    options: [
      { id: 'a', text: 'Hoziroq qo‘riqlashga xabar berib, kartani vaqtincha bloklataman' },
      { id: 'b', text: 'Dam olish kunlari izlayman, topilmasa, dushanba kuni aytaman' },
      { id: 'c', text: 'Dushanba kuni hamkasbimning kartasi bilan kirib turaman' },
      { id: 'd', text: 'Kartada manzil yozilmagan, shuning uchun shoshilmayman' },
    ],
    correct: 'a',
    explanation:
      'Kartani topgan odam dam olish kunlari binoga kirishi mumkin. Bloklash bir daqiqalik ish, karta uydan chiqsa, uni qayta yoqib berishadi. Birovning kartasi bilan kirsangiz, kim qachon kirgani chalkashib ketadi.',
    source: 'Qo‘shimcha mashq · Yo‘qolgan kirish kartasi',
  },
  {
    id: 'phys-door-code',
    topic: 'physical',
    icon: '🔢',
    scenario: 'Arxiv xonasi kodli qulf bilan yopiladi. Kod ikki yildan beri o‘zgarmagan, uni ishdan ketgan xodimlar ham biladi.',
    prompt: 'Nimani taklif qilasiz?',
    options: [
      { id: 'a', text: 'Kodni umumiy chatga yozib qo‘yishni, hamma bir xil bilsin' },
      { id: 'b', text: 'Eski kodni qoldirib, eshik tepasiga kamera o‘rnatishni' },
      { id: 'c', text: 'Kodni almashtirib, har ketgan xodimdan keyin yangilashni' },
      { id: 'd', text: 'Eski kod oxiriga bitta raqam qo‘shib, uni shu bilan qoldirishni' },
    ],
    correct: 'c',
    explanation:
      'Umumiy kodni bilganlar soni yildan yilga ortadi, kamera esa kirishni to‘xtatmaydi, faqat yozib oladi. Kodni muntazam, xodim ketganda esa darhol almashtiring. Yaxshisi — har kimning o‘z kartasi bo‘lsin.',
    source: 'Qo‘shimcha mashq · Kodli qulflar',
  },
];
