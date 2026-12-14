/**
 * Sirpanuvchi oynada kalit (IP) bo'yicha muvaffaqiyatsiz urinishlarni sanaydi (4-topshiriq, STRIDE: Spoofing / DoS).
 *
 * Login bo'yicha bloklash (5 urinish → 15 daqiqa) bitta hisobni himoyalaydi, lekin hujumchi bitta parolni
 * ko'p loginlarda sinab ko'rsa (password spraying), har bir login uchun 5 tadan kam urinish qiladi.
 * Bu cheklov bitta tarmoq manzilidan keladigan jami muvaffaqiyatsiz urinishlarni cheklaydi.
 * Soat tashqaridan beriladi — oq quti testida vaqtni boshqarish uchun.
 */
export class FailureLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly maxFailures: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  /** Bloklangan bo'lsa — qancha millisekund kutish kerak, aks holda 0 */
  retryAfter(key: string): number {
    const recent = this.recent(key);
    return recent.length >= this.maxFailures ? recent[0]! + this.windowMs - this.now() : 0;
  }

  fail(key: string): void {
    const recent = this.recent(key);
    recent.push(this.now());
    this.hits.set(key, recent);
  }

  /** Oynadan chiqqan urinishlarni tashlab, qolganlarini qaytaradi (xotira cheksiz o'smasligi uchun bo'sh kalit o'chiriladi) */
  private recent(key: string): number[] {
    const since = this.now() - this.windowMs;
    const list = (this.hits.get(key) ?? []).filter((t) => t > since);
    if (list.length) this.hits.set(key, list);
    else this.hits.delete(key);
    return list;
  }
}
