import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { authenticate } from '../../middleware/auth';
import * as service from './notification.service';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await service.list(req.user!.sub, { unreadOnly: req.query.unread === 'true' });
    res.json({ success: true, data });
  }),
);

router.get(
  '/unread-count',
  asyncHandler(async (req, res) => {
    const count = await service.unreadCount(req.user!.sub);
    res.json({ success: true, count });
  }),
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const data = await service.markRead(req.user!.sub, req.params.id);
    res.json({ success: true, data });
  }),
);

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    const data = await service.markAllRead(req.user!.sub);
    res.json({ success: true, data });
  }),
);

export default router;
