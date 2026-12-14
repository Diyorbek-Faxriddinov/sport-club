import { audit } from '../lib/audit';
import { money } from '../lib/format';
import type { DomainEvent, EventSubscriber } from './bus';

/** Concrete Observer: har bir hodisani audit jurnaliga yozadi (FR-22) */
export const auditSubscriber: EventSubscriber = {
  name: 'audit',
  async handle(event, ex) {
    switch (event.type) {
      case 'membership.sold': {
        const m = event.membership;
        await audit(event.actorId, 'create', 'membership', m.id, `${m.clientName} — ${m.planName}`, ex);
        if (event.payment) await audit(event.actorId, 'create', 'payment', event.payment.id, `${m.clientName} — ${money(event.payment.amount)}`, ex);
        break;
      }
      case 'payment.recorded':
        await audit(event.actorId, 'create', 'payment', event.payment.id, `${event.payment.clientName} — ${money(event.payment.amount)}`, ex);
        break;
    }
  },
};

/** Xabarnoma kanali (SMS, Telegram, …) — kanal turini NotificationSubscriber bilmaydi */
export interface NotificationChannel {
  readonly name: string;
  send(phone: string, text: string): Promise<void>;
}

/** Haqiqiy SMS/Telegram ulanmaguncha — konsolga yozuvchi kanal (FR-28 tayyorgarligi) */
export const consoleChannel: NotificationChannel = {
  name: 'console',
  async send(phone, text) {
    console.log(`[xabarnoma] ${phone}: ${text}`);
  },
};

export function notificationText(event: DomainEvent): string | null {
  switch (event.type) {
    case 'membership.sold': {
      const m = event.membership;
      return `«${m.planName}» abonementi rasmiylashtirildi: ${m.startDate} — ${m.endDate}.${event.payment ? ` To'lov: ${money(event.payment.amount)}.` : ''}`;
    }
    case 'payment.recorded':
      return event.payment.status === 'paid' ? `To'lovingiz qabul qilindi: ${money(event.payment.amount)}. Rahmat!` : null;
  }
}

/** Concrete Observer: mijozga xabar yuboradi. Kanal xatosi asosiy amalni buzmaydi. */
export class NotificationSubscriber implements EventSubscriber {
  readonly name = 'notification';
  readonly sent: { phone: string; text: string }[] = [];

  constructor(private readonly channel: NotificationChannel = consoleChannel) {}

  async handle(event: DomainEvent) {
    const text = notificationText(event);
    if (!text) return;
    const phone = event.type === 'membership.sold' ? event.membership.clientPhone : event.payment.clientPhone;
    try {
      await this.channel.send(phone, text);
      this.sent.push({ phone, text });
    } catch (e) {
      console.error(`[xabarnoma] ${this.channel.name} kanali xatosi:`, (e as Error).message);
    }
  }
}
