import { companyConfig } from '../../app/config';

/** Nishon ustidagi yorliq: faqat turini aytadi, xavfli yoki xavfsizligini emas */
export type ThreatKind = 'message' | 'file' | 'web' | 'call' | 'habit';

export const THREAT_KINDS: Record<ThreatKind, { icon: string; label: string }> = {
  message: { icon: '💬', label: 'Xabar' },
  file: { icon: '📁', label: 'Fayl' },
  web: { icon: '🌐', label: 'Sayt' },
  call: { icon: '📞', label: 'Qo‘ng‘iroq' },
  habit: { icon: '🙋', label: 'Odat' },
};

export interface ThreatItem {
  id: string;
  kind: ThreatKind;
  /** Nishondagi matn: uchib kelayotganda o‘qiladi, shuning uchun qisqa */
  text: string;
  threat: boolean;
  why: string;
}

const item =
  (threat: boolean) =>
  (id: string, kind: ThreatKind, text: string, why: string): ThreatItem => ({ id, kind, text, threat, why });
const bad = item(true);
const ok = item(false);
const { domain, phishingDomain } = companyConfig;

export const THREATS: ThreatItem[] = [
  bad('sms-code', 'message', '«SMS kodni menga yuboring»', 'Tasdiqlash kodi — hisobingiz kaliti. Uni hech kimga, hatto hamkasbga ham yubormang.'),
  bad('vote-link', 'message', '«Jiyanimga ovoz bering, kod keladi»', 'Ovoz berish bahonasi bilan messenjer hisobini o‘g‘irlashadi.'),
  bad('gift-fee', 'message', '«Sovg‘a yutdingiz, to‘lovini yuboring»', 'Yutuq uchun oldindan to‘lov so‘rash — firibgarlik belgisi.'),
  bad('boss-urgent', 'message', '«Men direktorman, pulni hozir o‘tkazing»', 'Rahbar nomi va shoshirish — bosim usuli. Boshqa kanal orqali tekshiring.'),
  bad('double-ext', 'file', 'hisob-faktura.pdf.exe', 'Oxirgi kengaytma — .exe: bu hujjat emas, dastur.'),
  bad('macro-doc', 'file', 'Notanish xatdagi «makrosni yoqing» hujjati', 'Makros zararli kodni ishga tushirishi mumkin.'),
  bad('crack', 'file', 'Forumdan olingan «bepul litsenziya» dasturi', 'Buzilgan dasturlar ichida ko‘pincha zararli kod bo‘ladi.'),
  bad('found-usb', 'file', 'Yo‘lakdan topilgan fleshkadagi rasmlar', 'Topilgan fleshka ataylab tashlab ketilgan bo‘lishi mumkin. Uni IT bo‘limiga bering.'),
  bad('fake-domain', 'web', `${phishingDomain} saytidagi kirish oynasi`, `Rasmiy domen — ${domain}. O‘xshash nom boshqa odamga tegishli.`),
  bad('domain-prefix', 'web', `${domain.split('.')[0]}.yangi-kirish.example`, 'Asosiy domen — yangi-kirish.example. Kompaniya nomi faqat boshiga qo‘yilgan.'),
  bad('update-popup', 'web', '«Virus topildi! Tozalagichni yuklang»', 'Brauzerdagi qo‘rqituvchi oyna zararli dasturga chorlaydi. Uni yoping.'),
  bad('unknown-extension', 'web', 'Barcha sahifalarni o‘qiydigan notanish kengaytma', 'Bunday ruxsat parol va ichki ma’lumotlarni ko‘rishga imkon beradi.'),
  bad('bank-call', 'call', '«Bankdanmiz, karta kodini ayting»', 'Bank xodimi karta kodini yoki SMS kodni so‘ramaydi.'),
  bad('remote-access', 'call', '«IT’danman, masofaviy kirish dasturini o‘rnating»', 'Kutilmagan qo‘ng‘iroqdagi odamga kompyuterni boshqarishga bermang.'),
  bad('refund-call', 'call', '«Pulingizni qaytaramiz, avval komissiya to‘lang»', 'Jabrlanganlarni ikkinchi marta aldashning keng tarqalgan usuli.'),
  bad('one-password', 'habit', 'Hamma saytga bitta parol qo‘yish', 'Bitta sayt buzilsa, qolgan hisoblar ham ochiladi.'),
  bad('sticker-password', 'habit', 'Parolni monitorga yopishtirib qo‘yish', 'Yoningizdan o‘tgan har kim uni ko‘radi.'),
  bad('unlocked-pc', 'habit', 'Kofega chiqqanda ekranni ochiq qoldirish', 'Bir necha soniya begona odamga yetarli. Ekranni qulflang.'),
  bad('tailgate', 'habit', 'Ruxsatnomasiz mehmonga eshikni ochib berish', 'Notanish odamni qabulxonaga kuzatib boring.'),
  bad('ai-personal', 'habit', 'Mijozlar ro‘yxatini ochiq AI xizmatiga yuklash', 'Shaxsiy ma’lumotlar tashkilot nazoratidan chiqib ketadi.'),
  bad('apk-invite', 'file', 'Messenjerdan kelgan «Taklifnoma.apk»', 'APK — dastur. U SMS kodlarni o‘qib, firibgarga yuborishi mumkin.'),
  bad(
    'mail-access-test',
    'web',
    'Pochtangizni o‘qishga ruxsat so‘ragan test sayti',
    'Test uchun xatlaringiz kerak emas. Bunday ruxsat parol almashtirilgandan keyin ham qolishi mumkin.',
  ),
  bad('sim-code-call', 'call', '«Operatordanmiz, SIM uchun kelgan kodni ayting»', 'Bu kod bilan raqamingizni boshqa SIM-kartaga o‘tkazib olishlari mumkin.'),
  bad(
    'vendor-new-account',
    'message',
    '«Rekvizitimiz o‘zgardi, bugun shu hisobga to‘lang»',
    'Rekvizit o‘zgarishini shartnomadagi telefon raqami orqali tasdiqlating.',
  ),
  bad('screen-control', 'habit', 'Notanish ilovaga ekranni boshqarish ruxsatini berish', 'Ilova ekraningizni o‘qib, o‘rningizga tugma bosishi mumkin.'),
  bad('report-tomorrow', 'habit', 'Virus haqida xabar berishni ertaga qoldirish', 'Zararli dastur bir kechada boshqa kompyuterlarga ham o‘tishi mumkin.'),

  ok('meeting-moved', 'message', '«Yig‘ilish 15:00 ga ko‘chdi»', 'Xabar kod, pul yoki havola ochishni so‘ramayapti.'),
  ok('call-back-ok', 'message', '«Shubhalansangiz, ichki raqamga qo‘ng‘iroq qiling»', 'Mustaqil tekshirishga undash — sog‘lom belgi.'),
  ok('hr-reminder', 'message', '«Ta’til arizasini kadrlar bo‘limiga olib keling»', 'Oddiy ish so‘rovi: maxfiy ma’lumot ham, shoshirish ham yo‘q.'),
  ok('expected-report', 'file', 'Hamkasb bilan kelishilgan hisobot.xlsx', 'Fayl kutilgan va yuboruvchi bilan oldindan kelishilgan.'),
  ok('backup', 'file', 'IT bo‘limi qilgan zaxira nusxa', 'Zaxira nusxa ma’lumotni shifrlovchi virusdan asraydi.'),
  ok('own-notes', 'file', 'O‘zingiz yaratgan yig‘ilish bayoni.docx', 'Faylni o‘zingiz yaratgansiz, manbasi ma’lum.'),
  ok('real-domain', 'web', `O‘zingiz yozib kirgan ${domain}`, 'Rasmiy domen va manzilni o‘zingiz tergansiz.'),
  ok('store-update', 'web', 'IT katalogidagi rasmiy yangilanish', 'Tasdiqlangan manbadan yangilash zaifliklarni yopadi.'),
  ok('bookmark', 'web', 'Xatcho‘pdan ochilgan ish portali', 'Xatcho‘p soxta havoladan himoya qiladi.'),
  ok('it-callback', 'call', 'Siz IT ichki raqamiga qilgan qo‘ng‘iroq', 'Raqamni o‘zingiz tergansiz — kim bilan gaplashayotganingiz aniq.'),
  ok('reception', 'call', '«Qabulxonadan: mehmoningiz keldi»', 'Maxfiy ma’lumot so‘ralmayapti, mehmonni o‘zingiz kutib olasiz.'),
  ok('courier', 'call', '«Kuryerman, hujjatni qabulxonaga qoldirdim»', 'Kod ham, to‘lov ham so‘ralmayapti.'),
  ok('mfa-on', 'habit', 'Ikki bosqichli himoyani yoqish', 'Parol o‘g‘irlansa ham hisobga kirish qiyinlashadi.'),
  ok('password-manager', 'habit', 'Parollarni parol menejerida saqlash', 'Har bir sayt uchun alohida, kuchli parol ishlatish osonlashadi.'),
  ok('lock-screen', 'habit', 'Joydan turganda ekranni qulflash', 'Begona odam hisobingizdan foydalana olmaydi.'),
  ok('report-mistake', 'habit', 'Xato bosilgan havolani darhol IT’ga aytish', 'Tez xabar berish zararni kamaytiradi.'),
  ok('badge-found', 'message', '«Kirish kartangiz topildi, qabulxonadan olib keting»', 'Kod, pul yoki havola yo‘q: kartani qabulxonadan o‘zingiz olasiz.'),
  ok(
    'version-restore',
    'file',
    'Bulut tarixidan tiklangan kechagi hisobot',
    'Versiyalar tarixi buzilgan yoki adashib o‘zgartirilgan faylni qaytarishga yordam beradi.',
  ),
  ok('named-share', 'web', 'Faqat ikki hamkasbingizga ochilgan bulut papkasi', 'Ruxsat nomma-nom berilgan: kim kirishi aniq.'),
  ok('it-evening-update', 'call', '«IT’danmiz, bugun 18:00 da server yangilanadi»', 'Faqat ogohlantirish: parol ham, kod ham, ruxsat ham so‘ralmayapti.'),
  ok('clean-desk', 'habit', 'Kechqurun hujjatlarni qulflanadigan tortmaga solish', 'Siz yo‘qligingizda xonaga kirganlar hujjatni ko‘ra olmaydi.'),
  ok('phone-update', 'habit', 'Telefonning tizim yangilanishini vaqtida o‘rnatish', 'Yangilanish ma’lum zaifliklarni yopadi.'),
];
