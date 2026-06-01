import { Router } from 'express';
import { Role } from '@prisma/client';
import authRoutes from '../modules/auth/auth.routes';
import companyRoutes from '../modules/companies/company.routes';
import customerRoutes from '../modules/customers/customer.routes';
import extinguisherRoutes from '../modules/extinguishers/extinguisher.routes';
import orderRoutes from '../modules/orders/order.routes';
import notificationRoutes from '../modules/notifications/notification.routes';
import dashboardRoutes from '../modules/dashboard/dashboard.routes';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { runExpiryScan } from '../jobs/expiryJob';

const router = Router();

router.get('/health', (_req, res) => res.json({ success: true, status: 'ok' }));

router.use('/auth', authRoutes);
router.use('/companies', companyRoutes);
router.use('/customers', customerRoutes);
router.use('/extinguishers', extinguisherRoutes);
router.use('/orders', orderRoutes);
router.use('/notifications', notificationRoutes);
router.use('/dashboard', dashboardRoutes);

// Manually trigger the expiry engine (admin/company) — useful for demos & ops.
router.post(
  '/jobs/expiry-scan',
  authenticate,
  authorize(Role.ADMIN, Role.COMPANY),
  asyncHandler(async (_req, res) => {
    const result = await runExpiryScan();
    res.json({ success: true, ...result });
  }),
);

export default router;
