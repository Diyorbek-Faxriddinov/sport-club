/**
 * 4-topshiriq — oq quti (white-box) birlik testlari.
 *
 * passwordIssue() ichida 5 ta yo'l bor (4 ta rad etish tarmog'i + «hammasi joyida»),
 * FailureLimiter ichida esa: chegaradan past / chegarada / oyna tugagan / bo'sh kalit tozalanadi.
 * Har bir tarmoq kamida bir marta ham «rost», ham «yolg'on» tomonga o'tishi tekshiriladi.
 * Vaqt tashqaridan beriladi (soxta soat) — testlar sekundlab kutmaydi.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { changePasswordSchema, PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH, passwordIssue } from '@sportklub/shared';
import { FailureLimiter } from '../src/lib/rate-limit';

describe('Oq quti: passwordIssue() — barcha tarmoqlar', () => {
  // Tarmoq B1: uzunlik < 8 (belgilar kod nuqtasi bo'yicha sanaladi)
  it('B1 rost: 7 belgi → «kamida 8 belgi»', () => {
    assert.match(passwordIssue('abcdef1')!, /kamida 8 belgi/);
  });
  it('B1 rost: bo‘sh satr → «kamida 8 belgi»', () => {
    assert.match(passwordIssue('')!, /kamida 8 belgi/);
  });
  it('B1 yolg‘on: aynan 8 belgi o‘tadi', () => {
    assert.equal(passwordIssue('abcdefg1'), null);
  });
  it('B1: emoji bitta belgi sanaladi (UTF-16 juftligi ikki emas)', () => {
    // '😀' JS'da length=2, lekin bitta belgi: 6 harf + 1 emoji = 7 belgi → rad
    assert.match(passwordIssue('abcde1😀')!, /kamida 8 belgi/);
  });

  // Tarmoq B2: UTF-8 bo'yicha > 72 bayt (bcrypt chegarasi)
  it('B2 yolg‘on: aynan 72 bayt (lotin) o‘tadi', () => {
    assert.equal(passwordIssue('a'.repeat(71) + '1'), null);
  });
  it('B2 rost: 73 bayt (lotin) → «juda uzun»', () => {
    assert.match(passwordIssue('a'.repeat(72) + '1')!, /juda uzun/);
  });
  it('B2 yolg‘on: kirill 35×2 + 2 = 72 bayt o‘tadi', () => {
    assert.equal(passwordIssue('ж'.repeat(35) + '12'), null);
  });
  it('B2 rost: kirill 36×2 + 1 = 73 bayt (atigi 37 belgi) → «juda uzun»', () => {
    assert.match(passwordIssue('ж'.repeat(36) + '1')!, /juda uzun/);
  });

  // Tarmoq B3: harf yo'q
  it('B3 rost: faqat raqamlar → «bitta harf»', () => {
    assert.match(passwordIssue('12345678')!, /bitta harf/);
  });
  it('B3 rost: raqam + belgilar, harfsiz → «bitta harf»', () => {
    assert.match(passwordIssue('1234!@#$')!, /bitta harf/);
  });
  it('B3 yolg‘on: Unicode harf (o‘zbek kirill) ham harf hisoblanadi', () => {
    assert.equal(passwordIssue('қўғҳ1234'), null);
  });

  // Tarmoq B4: raqam yo'q
  it('B4 rost: faqat harflar → «bitta raqam»', () => {
    assert.match(passwordIssue('abcdefgh')!, /bitta raqam/);
  });

  // Yo'l B5: barcha shartlar bajarilgan
  it('B5: harf + raqam + maxsus belgi → null (xato yo‘q)', () => {
    assert.equal(passwordIssue('Sport-Klub 2026!'), null);
  });

  it('tekshiruv tartibi: bir nechta qoida buzilsa birinchisi qaytadi', () => {
    // Qisqa VA harfsiz — birinchi tarmoq (uzunlik) xabari
    assert.match(passwordIssue('123')!, /kamida 8 belgi/);
  });

  it('konstantalar hujjatdagi qiymatlarga mos', () => {
    assert.equal(PASSWORD_MIN_LENGTH, 8);
    assert.equal(PASSWORD_MAX_BYTES, 72);
  });

  it('zod sxemasi passwordIssue xabarini maydon xatosi sifatida beradi', () => {
    const r = changePasswordSchema.safeParse({ currentPassword: 'x', newPassword: 'abcdefgh' });
    assert.equal(r.success, false);
    const issue = r.error!.issues.find((i) => i.path[0] === 'newPassword');
    assert.match(issue!.message, /bitta raqam/);
  });
});

describe('Oq quti: FailureLimiter — IP bo‘yicha cheklov', () => {
  const MIN = 60_000;
  const clock = () => {
    let t = 1_000_000;
    return { now: () => t, advance: (ms: number) => (t += ms) };
  };

  it('chegaradan past: 2 ta xato (limit 3) → bloklanmaydi', () => {
    const c = clock();
    const l = new FailureLimiter(3, 15 * MIN, c.now);
    l.fail('1.1.1.1');
    l.fail('1.1.1.1');
    assert.equal(l.retryAfter('1.1.1.1'), 0);
  });

  it('chegarada: 3-xatodan keyin bloklanadi, kutish = birinchi xato + oyna − hozir', () => {
    const c = clock();
    const l = new FailureLimiter(3, 15 * MIN, c.now);
    l.fail('ip');
    c.advance(1 * MIN);
    l.fail('ip');
    c.advance(1 * MIN);
    l.fail('ip');
    assert.equal(l.retryAfter('ip'), 13 * MIN);
  });

  it('kalitlar mustaqil: bir IP bloklansa, boshqasi bloklanmaydi', () => {
    const c = clock();
    const l = new FailureLimiter(1, 15 * MIN, c.now);
    l.fail('a');
    assert.ok(l.retryAfter('a') > 0);
    assert.equal(l.retryAfter('b'), 0);
  });

  it('sirpanuvchi oyna: eng eski xato oynadan chiqqach blok ochiladi', () => {
    const c = clock();
    const l = new FailureLimiter(2, 15 * MIN, c.now);
    l.fail('ip');
    c.advance(10 * MIN);
    l.fail('ip');
    assert.ok(l.retryAfter('ip') > 0);
    c.advance(5 * MIN); // birinchi xato aynan oyna chegarasida — endi hisobga olinmaydi
    assert.equal(l.retryAfter('ip'), 0);
    l.fail('ip'); // ikkinchi (10-daqiqadagi) xato hali oynada → yana 2 ta
    assert.equal(l.retryAfter('ip'), 10 * MIN);
  });

  it('oyna to‘liq tugasa kalit xotiradan o‘chiriladi (xotira o‘smaydi)', () => {
    const c = clock();
    const l = new FailureLimiter(5, 15 * MIN, c.now);
    l.fail('ip');
    c.advance(16 * MIN);
    assert.equal(l.retryAfter('ip'), 0);
    const hits = (l as unknown as { hits: Map<string, number[]> }).hits;
    assert.equal(hits.has('ip'), false);
  });

  it('standart soat (Date.now) bilan ham ishlaydi', () => {
    const l = new FailureLimiter(1, 15 * MIN);
    assert.equal(l.retryAfter('x'), 0);
    l.fail('x');
    const wait = l.retryAfter('x');
    assert.ok(wait > 14 * MIN && wait <= 15 * MIN);
  });
});
