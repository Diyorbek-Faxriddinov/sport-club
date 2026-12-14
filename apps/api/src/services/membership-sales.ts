import type { Membership, MembershipInput } from '@sportklub/shared';
import { findOverlap, OVERLAP_FIELD_MESSAGE, overlapMessage, todayISO } from '@sportklub/shared';
import { eq, sql } from 'drizzle-orm';
import { db, type DB } from '../db/client';
import { clients, memberships, payments, plans } from '../db/schema';
import { events as defaultBus, type EventBus } from '../events';
import { fieldError, HttpError, notFound } from '../lib/http';
import { loadMemberships } from './read';

/*
 * Facade patterni (3-topshiriq, 3-band — tuzilmaviy guruh).
 * Abonement sotish 6 ta quyi tizimni chaqiradi: mijozlar, tariflar, abonementlar,
 * to'lovlar, tranzaksiya va hodisalar shinasi. Route va testlar ularning hech birini
 * bilmaydi — faqat sell() ni chaqiradi.
 */
export class MembershipSalesFacade {
  constructor(
    private readonly database: DB = db,
    private readonly bus: EventBus = defaultBus,
  ) {}

  async sell(input: MembershipInput, actorId: number): Promise<Membership> {
    const client = await this.requireClient(input.clientId);
    const plan = await this.requireSellablePlan(input.planId);

    const id = await this.database.transaction(async (tx) => {
      // Parallel so'rovlarda ham ikki abonement ustma-ust tushmasligi uchun mijoz abonementlari qulflanadi
      const existing = await tx
        .select({ startDate: memberships.startDate, endDate: memberships.endDate })
        .from(memberships)
        .where(eq(memberships.clientId, input.clientId))
        .for('update');
      const overlap = findOverlap(existing, input);
      if (overlap) throw fieldError(409, overlapMessage(overlap), 'startDate', OVERLAP_FIELD_MESSAGE);

      const [{ id: membershipId }] = await tx
        .insert(memberships)
        .values({ clientId: input.clientId, planId: input.planId, startDate: input.startDate, endDate: input.endDate, price: input.price, createdAt: new Date() })
        .$returningId();

      let payment: { id: number; amount: number; method: MembershipInput['paymentMethod'] } | null = null;
      if (input.recordPayment && input.price > 0) {
        const [{ id: paymentId }] = await tx
          .insert(payments)
          .values({ clientId: input.clientId, membershipId, amount: input.price, method: input.paymentMethod, status: 'paid', paidOn: todayISO(), createdById: actorId, createdAt: new Date() })
          .$returningId();
        payment = { id: paymentId, amount: input.price, method: input.paymentMethod };
      }

      await this.bus.publish(
        {
          type: 'membership.sold',
          actorId,
          membership: { id: membershipId, clientId: client.id, clientName: client.fullName, clientPhone: client.phone, planName: plan.name, startDate: input.startDate, endDate: input.endDate, price: input.price },
          payment,
        },
        tx,
      );
      return membershipId;
    });

    const [m] = await loadMemberships({ where: sql`m.id = ${id}` });
    return m!;
  }

  private async requireClient(id: number) {
    const [c] = await this.database.select({ id: clients.id, fullName: clients.fullName, phone: clients.phone }).from(clients).where(eq(clients.id, id));
    if (!c) throw notFound('Mijoz');
    return c;
  }

  private async requireSellablePlan(id: number) {
    const [p] = await this.database.select({ name: plans.name, isActive: plans.isActive }).from(plans).where(eq(plans.id, id));
    if (!p) throw notFound('Tarif');
    if (!p.isActive) throw new HttpError(422, 'Bu tarif sotuvda emas');
    return p;
  }
}

export const membershipSales = new MembershipSalesFacade();
