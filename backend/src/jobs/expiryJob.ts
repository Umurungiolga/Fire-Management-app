import cron from 'node-cron';
import { ExtinguisherStatus, NotificationType, Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { computeStatus } from '../modules/extinguishers/extinguisher.status';
import { notify } from '../modules/notifications/notification.service';
import { sendMail, emailLayout } from '../lib/mailer';

/**
 * The expiry engine. Runs on a schedule:
 *  1. Recomputes each extinguisher's status from its expiry date.
 *  2. When status transitions to EXPIRING_SOON or EXPIRED, notifies the
 *     customer (in-app + email) and the company staff, so both parties can
 *     act and contact the relevant authorities.
 */
export async function runExpiryScan(): Promise<{ scanned: number; transitioned: number }> {
  const extinguishers = await prisma.extinguisher.findMany({
    where: { status: { notIn: [ExtinguisherStatus.REPLACED, ExtinguisherStatus.DECOMMISSIONED] } },
    include: {
      customer: { select: { name: true, email: true, userId: true } },
      company: { select: { id: true, name: true } },
    },
  });

  let transitioned = 0;

  for (const e of extinguishers) {
    const next = computeStatus(e.expiryDate, e.status);
    if (next === e.status) continue;

    await prisma.extinguisher.update({ where: { id: e.id }, data: { status: next } });
    transitioned++;

    const isExpired = next === ExtinguisherStatus.EXPIRED;
    const type = isExpired ? NotificationType.EXPIRED : NotificationType.EXPIRY_WARNING;
    const title = isExpired
      ? `🔴 Extinguisher ${e.serialNumber} has EXPIRED`
      : `🟠 Extinguisher ${e.serialNumber} is expiring soon`;
    const customerMsg = isExpired
      ? `Your fire extinguisher ${e.serialNumber} (${e.type}) expired on ${e.expiryDate.toDateString()}. It no longer provides reliable protection. Please arrange a replacement with ${e.company.name} and, if required by local regulation, notify the relevant fire safety authority.`
      : `Your fire extinguisher ${e.serialNumber} (${e.type}) will expire on ${e.expiryDate.toDateString()}. Please schedule servicing or replacement with ${e.company.name}.`;

    // Notify the customer (if they have a login) + email them.
    if (e.customer.userId) {
      await notify({
        userId: e.customer.userId,
        type,
        title,
        message: customerMsg,
        extinguisherId: e.id,
        email: e.customer.email,
      });
    } else if (e.customer.email) {
      // No login account: email the customer directly (no in-app record).
      await sendMail({ to: e.customer.email, subject: title, html: emailLayout(title, `<p>${customerMsg}</p>`) });
    }

    // Notify company staff in-app.
    const staff = await prisma.user.findMany({
      where: { companyId: e.company.id, role: { in: [Role.COMPANY, Role.ADMIN] } },
      select: { id: true },
    });
    for (const s of staff) {
      await notify({
        userId: s.id,
        type,
        title: `${title} — ${e.customer.name}`,
        message: `${e.customer.name}'s extinguisher ${e.serialNumber} is now ${next}. Reach out to coordinate replacement.`,
        extinguisherId: e.id,
      });
    }
  }

  // eslint-disable-next-line no-console
  console.log(`🛡️  Expiry scan: ${extinguishers.length} checked, ${transitioned} transitioned.`);
  return { scanned: extinguishers.length, transitioned };
}

export function scheduleExpiryJob() {
  if (!cron.validate(env.EXPIRY_CRON)) {
    // eslint-disable-next-line no-console
    console.error(`Invalid EXPIRY_CRON "${env.EXPIRY_CRON}" — expiry job not scheduled.`);
    return;
  }
  cron.schedule(env.EXPIRY_CRON, () => {
    runExpiryScan().catch((err) => console.error('Expiry scan failed:', err));
  });
  // eslint-disable-next-line no-console
  console.log(`⏰ Expiry engine scheduled (${env.EXPIRY_CRON}).`);
}
