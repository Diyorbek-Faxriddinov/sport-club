import type { PaymentMethod, PaymentStatus } from '@sportklub/shared';
import { db, type Executor } from '../db/client';

/*
 * Observer patterni (3-topshiriq, 3-band — xulq-atvor guruhi).
 * Biznes amali (abonement sotish, to'lov) faqat hodisani e'lon qiladi; kim va qanday
 * javob berishini (audit, SMS, Telegram, statistika) bilmaydi. Yangi reaksiya qo'shish uchun
 * yangi EventSubscriber yoziladi — amal kodi o'zgarmaydi.
 */

export interface MembershipSoldEvent {
  type: 'membership.sold';
  actorId: number;
  membership: { id: number; clientId: number; clientName: string; clientPhone: string; planName: string; startDate: string; endDate: string; price: number };
  payment: { id: number; amount: number; method: PaymentMethod } | null;
}

export interface PaymentRecordedEvent {
  type: 'payment.recorded';
  actorId: number;
  payment: { id: number; clientId: number; clientName: string; clientPhone: string; amount: number; status: PaymentStatus };
}

export type DomainEvent = MembershipSoldEvent | PaymentRecordedEvent;

/** Observer (kuzatuvchi) interfeysi */
export interface EventSubscriber {
  readonly name: string;
  /** `ex` — hodisa e'lon qilingan tranzaksiya: audit kabi yozuvlar ma'lumot bilan birga saqlanadi yoki birga bekor bo'ladi */
  handle(event: DomainEvent, ex: Executor): Promise<void>;
}

/** Subject: kuzatuvchilar ro'yxatini yuritadi va hodisani ularga tarqatadi */
export class EventBus {
  private readonly subscribers = new Set<EventSubscriber>();

  /** Obuna; qaytgan funksiya obunani bekor qiladi */
  subscribe(subscriber: EventSubscriber): () => void {
    this.subscribers.add(subscriber);
    return () => this.subscribers.delete(subscriber);
  }

  async publish(event: DomainEvent, ex: Executor = db): Promise<void> {
    for (const s of this.subscribers) await s.handle(event, ex);
  }

  get size(): number {
    return this.subscribers.size;
  }
}
