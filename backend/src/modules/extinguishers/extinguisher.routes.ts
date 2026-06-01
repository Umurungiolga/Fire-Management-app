import { Router } from 'express';
import { z } from 'zod';
import { ExtinguisherStatus, ExtinguisherType, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { asyncHandler } from '../../utils/asyncHandler';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { ApiError } from '../../utils/apiError';
import { companyReadFilter, resolveCompanyScope } from '../../utils/scope';
import { computeStatus, daysUntil } from './extinguisher.status';

const router = Router();
router.use(authenticate);

const createSchema = z.object({
  body: z.object({
    serialNumber: z.string().min(3),
    type: z.nativeEnum(ExtinguisherType),
    capacityKg: z.coerce.number().positive(),
    location: z.string().optional(),
    manufactureDate: z.coerce.date(),
    expiryDate: z.coerce.date(),
    purchaseDate: z.coerce.date().optional(),
    customerId: z.string(),
    orderId: z.string().optional(),
    companyId: z.string().optional(),
  }),
});

const updateSchema = z.object({
  body: z.object({
    location: z.string().optional(),
    expiryDate: z.coerce.date().optional(),
    lastInspectedAt: z.coerce.date().optional(),
    status: z.nativeEnum(ExtinguisherStatus).optional(),
  }),
});

const listSchema = z.object({
  query: z.object({
    status: z.nativeEnum(ExtinguisherStatus).optional(),
    customerId: z.string().optional(),
    search: z.string().optional(),
  }),
});

function withComputed<T extends { expiryDate: Date }>(e: T) {
  return { ...e, daysUntilExpiry: daysUntil(e.expiryDate) };
}

router.get(
  '/',
  validate(listSchema),
  asyncHandler(async (req, res) => {
    const where: Record<string, unknown> = { ...companyReadFilter(req) };
    if (req.query.status) where.status = req.query.status;
    if (req.query.customerId) where.customerId = req.query.customerId;
    if (req.query.search) {
      where.OR = [
        { serialNumber: { contains: String(req.query.search), mode: 'insensitive' } },
        { location: { contains: String(req.query.search), mode: 'insensitive' } },
      ];
    }

    const data = await prisma.extinguisher.findMany({
      where,
      include: { customer: { select: { name: true } }, company: { select: { name: true } } },
      orderBy: { expiryDate: 'asc' },
    });
    res.json({ success: true, data: data.map(withComputed) });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const e = await prisma.extinguisher.findUnique({
      where: { id: req.params.id },
      include: { customer: true, company: true, order: true },
    });
    if (!e) throw ApiError.notFound('Extinguisher not found');
    res.json({ success: true, data: withComputed(e) });
  }),
);

router.post(
  '/',
  authorize(Role.ADMIN, Role.COMPANY),
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const companyId = resolveCompanyScope(req, req.body.companyId);
    if (!companyId) throw ApiError.badRequest('companyId is required');

    const customer = await prisma.customer.findUnique({ where: { id: req.body.customerId } });
    if (!customer) throw ApiError.badRequest('customerId does not reference a valid customer');

    const status = computeStatus(req.body.expiryDate);
    const data = await prisma.extinguisher.create({
      data: {
        serialNumber: req.body.serialNumber,
        type: req.body.type,
        capacityKg: req.body.capacityKg,
        location: req.body.location,
        manufactureDate: req.body.manufactureDate,
        purchaseDate: req.body.purchaseDate ?? new Date(),
        expiryDate: req.body.expiryDate,
        status,
        customerId: req.body.customerId,
        companyId,
        orderId: req.body.orderId,
      },
    });
    res.status(201).json({ success: true, data: withComputed(data) });
  }),
);

router.patch(
  '/:id',
  authorize(Role.ADMIN, Role.COMPANY),
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.extinguisher.findUnique({ where: { id: req.params.id } });
    if (!existing) throw ApiError.notFound('Extinguisher not found');

    const expiryDate = req.body.expiryDate ?? existing.expiryDate;
    const status = req.body.status ?? computeStatus(expiryDate, existing.status);

    const data = await prisma.extinguisher.update({
      where: { id: req.params.id },
      data: { ...req.body, status },
    });
    res.json({ success: true, data: withComputed(data) });
  }),
);

router.delete(
  '/:id',
  authorize(Role.ADMIN, Role.COMPANY),
  asyncHandler(async (req, res) => {
    await prisma.notification.deleteMany({ where: { extinguisherId: req.params.id } });
    await prisma.extinguisher.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  }),
);

export default router;
