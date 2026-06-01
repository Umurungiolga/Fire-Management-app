import { Router } from 'express';
import { ExtinguisherStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { asyncHandler } from '../../utils/asyncHandler';
import { authenticate } from '../../middleware/auth';
import { companyReadFilter } from '../../utils/scope';

const router = Router();
router.use(authenticate);

router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const scope = companyReadFilter(req);

    const [total, active, expiringSoon, expired, byType, upcoming] = await Promise.all([
      prisma.extinguisher.count({ where: scope }),
      prisma.extinguisher.count({ where: { ...scope, status: ExtinguisherStatus.ACTIVE } }),
      prisma.extinguisher.count({ where: { ...scope, status: ExtinguisherStatus.EXPIRING_SOON } }),
      prisma.extinguisher.count({ where: { ...scope, status: ExtinguisherStatus.EXPIRED } }),
      prisma.extinguisher.groupBy({ by: ['type'], where: scope, _count: { _all: true } }),
      prisma.extinguisher.findMany({
        where: { ...scope, status: { in: [ExtinguisherStatus.EXPIRING_SOON, ExtinguisherStatus.EXPIRED] } },
        orderBy: { expiryDate: 'asc' },
        take: 8,
        include: { customer: { select: { name: true } } },
      }),
    ]);

    res.json({
      success: true,
      data: {
        totals: { total, active, expiringSoon, expired },
        byType: byType.map((b) => ({ type: b.type, count: b._count._all })),
        upcoming,
      },
    });
  }),
);

export default router;
