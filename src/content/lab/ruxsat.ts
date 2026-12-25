import type { AccessBoard, AccessCell } from '../../lab/access';
import type { LabTask } from '../../lab/run';

export interface AccessTask extends LabTask {
  board: AccessBoard;
}

const no = (extra: string): AccessCell => ({ need: 0, extra });
const view = (miss: string, extra: string): AccessCell => ({ need: 1, miss, extra });
const edit = (miss: string): AccessCell => ({ need: 2, miss });
const on = (miss: string): AccessCell => ({ need: 1, miss });

export const FREE_BOARD: AccessBoard = {
  max: 2,
  corner: 'Do‘kon jamoasi',
  cols: ['Yetkazish manzillari', 'Kassa hisoboti', 'Do‘kon sahifasi'],
  rows: [
    {
      name: 'Sardor',
      role: 'kuryer',
      job: 'Buyurtmani manzilga olib boradi',
      cells: [
        view('Sardor manzilni ko‘rmaydi, buyurtmalar omborda qoladi.', 'Sardor adashib manzilni o‘chirib yuborsa, buyurtma yo‘qoladi.'),
        no('Sardorning telefoni yo‘qolsa, kunlik savdo summasi begonaga ko‘rinadi.'),
        no('Sardorning hisobi buzilsa, do‘kon nomidan soxta aksiya chiqadi.'),
      ],
    },
    {
      name: 'Lola',
      role: 'sotuvchi',
      job: 'Manzillarni yozadi, kunlik kassani kiritadi',
      cells: [
        edit('Lola yangi buyurtma manzilini yoza olmaydi.'),
        edit('Lola kunlik savdoni kirita olmaydi, hisobot bo‘sh qoladi.'),
        no('Lola sahifani yuritmaydi, uning buzilgan hisobi esa e’lonlarni o‘chira oladi.'),
      ],
    },
    {
      name: 'Aziz',
      role: 'marketolog',
      job: 'Do‘kon sahifasiga e’lon joylaydi',
      cells: [
        no('Aziz mijozlarning uy manzilini ko‘radi. Reklama uchun bu kerak emas.'),
        no('Aziz kassa summalarini ko‘radi, fayl u orqali ham tarqalishi mumkin.'),
        edit('Aziz e’lon joylay olmaydi, aksiya kechikadi.'),
      ],
    },
  ],
};

export const ACCESS_TASKS: AccessTask[] = [
  {
    id: 'phone',
    field: 'data',
    tries: 2,
    prompt: 'Telefondagi to‘rtta ilovaga faqat ishi uchun zarur ruxsatlarni bering.',
    hint: 'Har bir ustunda so‘rang: bu ruxsatsiz ilova o‘z ishini qila oladimi?',
    lesson:
      'Ilova ruxsat so‘rasa, avval uning ishini o‘ylang. Fonarikka kontaktlar kerak emas. Keraksiz ruxsatni sozlamalardan istalgan payt qaytarib olsa bo‘ladi.',
    board: {
      max: 1,
      corner: 'Ilova',
      cols: ['Kamera', 'Mikrofon', 'Kontaktlar', 'Joylashuv'],
      rows: [
        {
          name: 'Xarita',
          role: 'navigator',
          job: 'Turgan joyingizdan yo‘l ko‘rsatadi',
          cells: [
            no('Xarita yo‘l ko‘rsatish uchun suratga olmaydi.'),
            no('Xarita yo‘l davomida suhbatni eshita oladi.'),
            no('Xarita barcha tanishlaringiz raqamini ko‘chirib olishi mumkin.'),
            on('Xarita qayerda turganingizni bilmaydi va yo‘l chiza olmaydi.'),
          ],
        },
        {
          name: 'Uchrashuv',
          role: 'video qo‘ng‘iroq',
          job: 'Havola orqali video yig‘ilish ochadi',
          cells: [
            on('Hamkasblar sizni ko‘rmaydi.'),
            on('Hamkasblar sizni eshitmaydi.'),
            no('Yig‘ilishga havola bilan kiriladi, kontaktlar ro‘yxati bekorga serverga ketadi.'),
            no('Uchrashuv ilovasi kun bo‘yi qayerda yurganingizni biladi.'),
          ],
        },
        {
          name: 'Fonarik',
          role: 'chiroq',
          job: 'Chiroqni yoqadi va o‘chiradi',
          cells: [
            no('Zamonaviy telefonda chiroq uchun suratga olish ruxsati kerak emas.'),
            no('Fonarik xonadagi suhbatni yozib olishi mumkin.'),
            no('Fonarik kontaktlaringizni reklama beruvchiga sotishi mumkin.'),
            no('Fonarik qayerda yashashingizni bilib oladi.'),
          ],
        },
        {
          name: 'Skaner',
          role: 'hujjat skaneri',
          job: 'Qog‘ozni suratga olib, PDF qiladi',
          cells: [
            on('Skaner hujjatni suratga ola olmaydi.'),
            no('Skanerga ovoz kerak emas, lekin u suhbatni eshita oladi.'),
            no('Skaner mijozlaringiz raqamlarini ko‘chirib olishi mumkin.'),
            no('Har bir hujjat qayerda skaner qilingani yozilib boradi.'),
          ],
        },
      ],
    },
  },
  {
    id: 'folder',
    field: 'cloud',
    tries: 2,
    prompt: 'Bo‘limning umumiy papkasini oching: hamma o‘z ishini qilsin, ortiqchasini ko‘rmasin.',
    hint: 'Ish tavsifidagi fe’lga qarang: «ko‘radi» uchun ko‘rish, «tuzadi» uchun tahrirlash kerak.',
    lesson: 'Ko‘rish va tahrirlash — ikki xil huquq. Kimdir faqat o‘qisa, tahrirlashni bermang: bitta buzilgan hisob kamroq zarar yetkazadi.',
    board: {
      max: 2,
      corner: 'Xodim',
      cols: ['Oylik jadvali', 'Xodimlar ro‘yxati', 'Reklama rasmlari'],
      rows: [
        {
          name: 'Nilufar',
          role: 'buxgalter',
          job: 'Oylik jadvalini tuzadi, ismlarni ro‘yxatdan ko‘radi',
          cells: [
            edit('Nilufar oylik jadvalini to‘ldira olmaydi, maosh kechikadi.'),
            view('Nilufar kimga oylik yozishni bilmaydi.', 'Nilufar adashib xodimni ro‘yxatdan o‘chirib yuborishi mumkin.'),
            no('Reklama rasmlari buxgalterga kerak emas, fayl tarqaladigan yana bir joy paydo bo‘ladi.'),
          ],
        },
        {
          name: 'Jasur',
          role: 'kadrlar',
          job: 'Xodimlar ro‘yxatini yangilaydi',
          cells: [
            no('Jasur hammaning maoshini ko‘radi, uning ishiga bu kerak emas.'),
            edit('Yangi xodim ro‘yxatga qo‘shilmaydi.'),
            no('Jasur chiqmagan reklamani ko‘radi. Uning hisobi buzilsa, rasm muddatidan oldin tarqaladi.'),
          ],
        },
        {
          name: 'Sevara',
          role: 'dizayner',
          job: 'Reklama rasmlarini chizadi',
          cells: [
            no('Dizaynerning kompyuteri buzilsa, hammaning maoshi oshkor bo‘ladi.'),
            no('Sevara hamkasblarining shaxsiy telefon va manzillarini ko‘radi.'),
            edit('Sevara tayyor rasmni papkaga joylay olmaydi.'),
          ],
        },
        {
          name: 'Rustam',
          role: 'bo‘lim boshlig‘i',
          job: 'Oylik jadvali va reklama rasmlarini ko‘rib tasdiqlaydi',
          cells: [
            view('Rustam jadvalni ko‘rmasdan tasdiqlay olmaydi.', 'Tasdiqlovchi summani o‘zi o‘zgartira olsa, xatoni hech kim payqamaydi.'),
            no('Lavozim katta bo‘lsa ham, bu ishga shaxsiy ma’lumotlar kerak emas.'),
            view('Rustam rasmlarni ko‘rmaydi, reklama tasdiqsiz qoladi.', 'Rustam adashib tayyor rasmni almashtirib qo‘yishi mumkin.'),
          ],
        },
      ],
    },
  },
  {
    id: 'moves',
    field: 'accounts',
    tries: 2,
    prompt: 'Bo‘limda o‘zgarishlar bo‘ldi, ruxsatlar esa eskicha qolgan. Ularni bugungi ishga moslang.',
    hint: 'Eski ruxsatlar o‘z-o‘zidan yo‘qolmaydi. Avval ishdan ketgan odamni, keyin bo‘lim almashtirganini tekshiring.',
    lesson: 'Odam ketganda yoki ishi o‘zgarganda ruxsatlarni shu kuni qayta ko‘rib chiqing. Unutilgan hisob hujumchi uchun ochiq eshik bo‘lib qoladi.',
    board: {
      max: 2,
      corner: 'Xodim',
      cols: ['Nomzodlar hujjatlari', 'Reklama rejasi', 'Buyurtmalar'],
      rows: [
        {
          name: 'Dilnoza',
          role: 'kadrlardan marketingga o‘tdi',
          job: 'Endi reklama rejasini yozadi',
          start: [2, 0, 0],
          cells: [
            no('Dilnoza nomzodlarning pasport nusxalarini hali ham ochadi, vazifasi esa boshqa.'),
            edit('Dilnoza yangi ishini boshlay olmaydi.'),
            no('Dilnozaga mijozlar buyurtmasi kerak emas.'),
          ],
        },
        {
          name: 'Otabek',
          role: 'kecha ishdan ketdi',
          job: 'Ishlarini rahbariga topshirgan',
          start: [1, 2, 2],
          cells: [
            no('Ishdan ketgan odam nomzodlarning shaxsiy hujjatlarini ko‘ra oladi.'),
            no('Otabekning eski hisobidan reklama rejasini o‘zgartirish yoki raqobatchiga berish mumkin.'),
            no('Egasiz qolgan hisob buzilsa, buyurtmalar o‘zgarganini hech kim sezmaydi.'),
          ],
        },
        {
          name: 'Kamola',
          role: 'amaliyotchi',
          job: 'Buyurtmalarni ko‘rib o‘rganadi',
          start: [0, 0, 2],
          cells: [
            no('Amaliyotchiga begonalarning pasport nusxasi ochiladi.'),
            no('E’lon qilinmagan reja ortiqcha odamga ochiladi.'),
            view('Kamola buyurtmalarni ko‘rmaydi va o‘rgana olmaydi.', 'Kamola mashq paytida haqiqiy buyurtmani o‘zgartirib qo‘yishi mumkin.'),
          ],
        },
      ],
    },
  },
  {
    id: 'partner',
    field: 'cloud',
    tries: 2,
    prompt: 'Hujjatlar «havolasi bor har kimga» ochilgan. Hamkor firma bilan ishlash uchun ruxsatlarni to‘g‘rilang.',
    hint: 'Havola osongina boshqa odamga o‘tib ketadi. Ruxsatni havolaga emas, aniq odamga bering.',
    lesson:
      'Tashqi hamkorga nomi bilan va faqat kerakli faylga ruxsat bering, ish tugaganda uni yoping. «Havolasi bor har kim» sozlamasi kim o‘qiganini nazorat qilishga imkon bermaydi.',
    board: {
      max: 2,
      corner: 'Kimga',
      cols: ['Tijorat taklifi', 'Ichki narx hisobi', 'Loyiha rejasi'],
      rows: [
        {
          name: 'Havolasi bor har kim',
          role: 'noma’lum odamlar',
          job: 'Loyihada vazifasi yo‘q',
          start: [1, 1, 1],
          cells: [
            no('Taklif havola orqali raqobatchiga yetib borsa, siz buni bilmaysiz.'),
            no('Ichki narxlar begona odamga ochiq.'),
            no('Loyiha muddatlari guruhga tashlangan bitta havola orqali tarqaladi.'),
          ],
        },
        {
          name: 'Farhod',
          role: 'hamkor firma vakili',
          job: 'Taklifni o‘qiydi, rejaga o‘z muddatlarini yozadi',
          cells: [
            view('Farhod taklifni o‘qiy olmaydi, kelishuv to‘xtaydi.', 'Farhod taklifdagi shartlarni o‘zi o‘zgartira oladi.'),
            no('Farhod sizning eng past narxingizni bilib oladi va savdolashadi.'),
            edit('Farhod o‘z muddatlarini rejaga yoza olmaydi.'),
          ],
        },
        {
          name: 'Zuhra',
          role: 'loyiha rahbari',
          job: 'Uchala hujjatni ham yozadi va yangilaydi',
          cells: [edit('Zuhra taklifni yangilay olmaydi.'), edit('Zuhra narxni hisoblay olmaydi.'), edit('Zuhra rejani yurita olmaydi.')],
        },
      ],
    },
  },
];
