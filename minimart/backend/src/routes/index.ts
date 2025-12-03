import { Router, Request, Response } from 'express';
import adminSecret from '../middleware/adminSecret';
import categoryRoutes from './category.routes';
import itemRoutes from './item.routes';
import saleRoutes from './sale.routes';
import reportRoutes from '../reports/report.routes';

const router = Router();

/**
 * @route   GET /api/health
 * @desc    Health check endpoint (public)
 * @access  Public
 */
router.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

/**
 * Protected routes - require x-admin-secret header
 */
router.use('/categories', adminSecret, categoryRoutes);
router.use('/items', adminSecret, itemRoutes);
router.use('/sales', adminSecret, saleRoutes);
router.use('/reports', adminSecret, reportRoutes);

export default router;
