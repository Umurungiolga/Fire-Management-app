import { Request } from 'express';
import { Role } from '@prisma/client';
import { ApiError } from './apiError';

/**
 * Resolves which company a write should target.
 * - COMPANY users are locked to their own company.
 * - ADMINs may pass an explicit companyId.
 */
export function resolveCompanyScope(req: Request, requested?: string): string | undefined {
  const { role, companyId } = req.user!;
  if (role === Role.COMPANY) {
    if (!companyId) throw ApiError.forbidden('Your account is not linked to a company');
    return companyId;
  }
  if (role === Role.ADMIN) return requested;
  throw ApiError.forbidden();
}

/** Returns a Prisma `where` fragment that scopes reads to the caller's company/account. */
export function companyReadFilter(req: Request): Record<string, unknown> {
  const { role, companyId, sub } = req.user!;
  if (role === Role.ADMIN) return {};
  if (role === Role.COMPANY) return { companyId: companyId ?? '__none__' };
  // CUSTOMER: scope to records owned by their linked customer profile.
  return { customer: { userId: sub } };
}
