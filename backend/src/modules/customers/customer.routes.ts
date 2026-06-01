import { Router } from 'express';
import { z } from 'zod';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { asyncHandler } from '../../utils/asyncHandler';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { ApiError } from '../../utils/apiError';
import { resolveCompanyScope } from '../../utils/scope';

const router = Router();
router.use(authenticate);

const createSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().optional(),
    address: z.string().optional(),
    // Admin may target a company; company users default to their own.
    companyId: z.string().optional(),
    // Optionally create a linked login account for the customer.
    createAccount: z.boolean().optional(),
  }),
});

// Companies see their customers; admins see all; customers see only themselves.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { role, sub } = req.user!;
    let where = {};
    if (role === Role.COMPANY) where = { companyId: req.user!.companyId ?? '__none__' };
    if (role === Role.CUSTOMER) where = { userId: sub };

    const data = await prisma.customer.findMany({
      where,
      include: { _count: { select: { extinguishers: true, orders: true } }, company: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data });
  }),
);

router.post(
  '/',
  authorize(Role.ADMIN, Role.COMPANY),
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const companyId = resolveCompanyScope(req, req.body.companyId);
    if (!companyId) throw ApiError.badRequest('companyId is required');

    const { name, email, phone, address, createAccount } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const customer = await prisma.$transaction(async (tx) => {
      let userId: string | undefined;
      if (createAccount) {
        const existing = await tx.user.findUnique({ where: { email: normalizedEmail } });
        const user = existing
          ? existing
          : await tx.user.create({
              data: { email: normalizedEmail, name, phone, role: Role.CUSTOMER },
            });
        userId = user.id;
      }
      return tx.customer.create({
        data: { name, email: normalizedEmail, phone, address, companyId, userId },
      });
    });

    res.status(201).json({ success: true, data: customer });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: { extinguishers: true, orders: true, company: { select: { name: true } } },
    });
    if (!customer) throw ApiError.notFound('Customer not found');
    res.json({ success: true, data: customer });
  }),
);

export default router;
