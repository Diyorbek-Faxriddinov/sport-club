// Parol siyosati (4-topshiriq, XT-08). Forma, API va mock server shu bitta funksiyadan foydalanadi.
//
// Nega bayt, belgi emas: bcrypt parolning faqat dastlabki 72 baytini ishlatadi, qolganini jimgina
// tashlab yuboradi. 80 belgili parolni saqlab, so'ng oxiri boshqacha parol bilan kirish mumkin edi
// (qora quti testi P-12). Kirill harfi UTF-8 da 2 bayt — 37 ta kirill belgi allaqachon 73 bayt.

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

const encoder = new TextEncoder();

/** Parol siyosatga mos bo'lsa — null, aks holda foydalanuvchiga ko'rsatiladigan xabar */
export function passwordIssue(password: string): string | null {
  if ([...password].length < PASSWORD_MIN_LENGTH) return `Parol kamida ${PASSWORD_MIN_LENGTH} belgidan iborat bo'lsin`;
  if (encoder.encode(password).length > PASSWORD_MAX_BYTES) return `Parol juda uzun: ko'pi bilan ${PASSWORD_MAX_BYTES} bayt (lotin harflarida ${PASSWORD_MAX_BYTES} belgi)`;
  if (!/\p{L}/u.test(password)) return "Parolda kamida bitta harf bo'lsin";
  if (!/\p{Nd}/u.test(password)) return "Parolda kamida bitta raqam bo'lsin";
  return null;
}
