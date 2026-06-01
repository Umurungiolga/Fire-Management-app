import { ExtinguisherStatus } from '@prisma/client';
import { env } from '../../config/env';

const DAY_MS = 86_400_000;

export function daysUntil(date: Date): number {
  return Math.ceil((date.getTime() - Date.now()) / DAY_MS);
}

/**
 * Derives the lifecycle status from the expiry date.
 * Manual states (REPLACED, DECOMMISSIONED) are preserved.
 */
export function computeStatus(expiryDate: Date, current?: ExtinguisherStatus): ExtinguisherStatus {
  if (current === ExtinguisherStatus.REPLACED || current === ExtinguisherStatus.DECOMMISSIONED) {
    return current;
  }
  const days = daysUntil(expiryDate);
  if (days <= 0) return ExtinguisherStatus.EXPIRED;
  if (days <= env.EXPIRY_WARNING_DAYS) return ExtinguisherStatus.EXPIRING_SOON;
  return ExtinguisherStatus.ACTIVE;
}
