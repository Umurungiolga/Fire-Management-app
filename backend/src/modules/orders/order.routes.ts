import { Router } from 'express';
import { z } from 'zod';
import { OrderStatus, Role } from '@prisma/client';
import { customAlphabet } from 'nanoid';
import { prisma } from '../../lib/prisma';
import { asyncHandler } from '../../utils/asyncHandler';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { ApiError } from '../../utils/apiError';
import { companyReadFilter, resolveCompanyScope } from '../../utils/scope';

const router = Router();
router.use(authenticate);

const orderNo = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ0123456789', 8);

const createSchema = z.object({
  body: z.object({
    customerId: z.string(),
    quantity: z.coerce.number().int().positive(),
    totalAmount: z.coerce.number().nonnegative().default(0),
    notes: z.string().optional(),
    companyId: z.string().optional(),
  }),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await prisma.order.findMany({
      where: companyReadFilter(req),
      include: {
        customer: { select: { name: true, email: true } },
        company: { select: { name: true } },
        _count: { select: { extinguishers: true } },
      },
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

    const data = await prisma.order.create({
      data: {
        orderNumber: `ORD-${orderNo()}`,
        customerId: req.body.customerId,
        companyId,
        quantity: req.body.quantity,
        totalAmount: req.body.totalAmount,
        notes: req.body.notes,
        status: OrderStatus.CONFIRMED,
      },
    });
    res.status(201).json({ success: true, data });
  }),
);

router.patch(
  '/:id/status',
  authorize(Role.ADMIN, Role.COMPANY),
  validate(z.object({ body: z.object({ status: z.nativeEnum(OrderStatus) }) })),
  asyncHandler(async (req, res) => {
    const data = await prisma.order.update({
      where: { id: req.params.id },
      data: { status: req.body.status },
    });
    res.json({ success: true, data });
  }),
);

export default router;
