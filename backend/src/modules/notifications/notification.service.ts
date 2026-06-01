import { NotificationChannel, NotificationType } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { sendMail, emailLayout } from '../../lib/mailer';

interface NotifyArgs {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  extinguisherId?: string;
  email?: string; // if provided, also send an email copy
}

/** Create an in-app notification and optionally mirror it over email. */
export async function notify({ userId, type, title, message, extinguisherId, email }: NotifyArgs) {
  await prisma.notification.create({
    data: { userId, type, title, message, extinguisherId, channel: NotificationChannel.IN_APP },
  });

  if (email) {
    await sendMail({ to: email, subject: title, html: emailLayout(title, `<p>${message}</p>`) });
    await prisma.notification.create({
      data: { userId, type, title, message, extinguisherId, channel: NotificationChannel.EMAIL },
    });
  }
}

export async function list(userId: string, opts: { unreadOnly?: boolean } = {}) {
  return prisma.notification.findMany({
    where: { userId, channel: NotificationChannel.IN_APP, ...(opts.unreadOnly ? { read: false } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { extinguisher: { select: { serialNumber: true } } },
  });
}

export async function markRead(userId: string, id: string) {
  await prisma.notification.updateMany({ where: { id, userId }, data: { read: true } });
  return { id, read: true };
}

export async function markAllRead(userId: string) {
  await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  return { ok: true };
}

export async function unreadCount(userId: string) {
  return prisma.notification.count({
    where: { userId, read: false, channel: NotificationChannel.IN_APP },
  });
}
