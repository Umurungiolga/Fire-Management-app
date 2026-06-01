import { Router } from 'express';
import { z } from 'zod';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { asyncHandler } from '../../utils/asyncHandler';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { ApiError } from '../../utils/apiError';

const router = Router();
router.use(authenticate);

const upsertSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().optional(),
    address: z.string().optional(),
    licenseNumber: z.string().optional(),
  }),
});

// Admins see all companies; a company user sees only their own.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const where = req.user!.role === Role.ADMIN ? {} : { id: req.user!.companyId ?? '__none__' };
    const data = await prisma.company.findMany({
      where,
      include: { _count: { select: { customers: true, extinguishers: true, orders: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const company = await prisma.company.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { customers: true, extinguishers: true, orders: true } } },
    });
    if (!company) throw ApiError.notFound('Company not found');
    res.json({ success: true, data: company });
  }),
);

router.post(
  '/',
  authorize(Role.ADMIN),
  validate(upsertSchema),
  asyncHandler(async (req, res) => {
    const data = await prisma.company.create({ data: req.body });
    res.status(201).json({ success: true, data });
  }),
);

router.patch(
  '/:id',
  authorize(Role.ADMIN, Role.COMPANY),
  asyncHandler(async (req, res) => {
    if (req.user!.role === Role.COMPANY && req.user!.companyId !== req.params.id) {
      throw ApiError.forbidden();
    }
    const data = await prisma.company.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data });
  }),
);

export default router;
