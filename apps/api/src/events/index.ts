import { EventBus } from './bus';
import { auditSubscriber, NotificationSubscriber } from './subscribers';

export * from './bus';
export * from './subscribers';

/** Ilova bo'ylab yagona hodisalar shinasi va standart kuzatuvchilar */
export const events = new EventBus();
export const notifications = new NotificationSubscriber();

events.subscribe(auditSubscriber);
events.subscribe(notifications);
