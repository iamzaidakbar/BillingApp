import { Router, Request, Response } from 'express';
import adminSecret from '../middleware/adminSecret';
import { salesRateLimiter, reportRateLimiter } from '../middleware/rateLimit';
import { staticDataCacheMiddleware, reportCacheMiddleware } from '../middleware/cache';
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

// Categories - with caching for GET requests
router.use('/categories', adminSecret, categoryRoutes);

// Items - with caching for GET requests
router.use('/items', adminSecret, itemRoutes);

// Sales - with specific rate limiting
router.use('/sales', adminSecret, salesRateLimiter, saleRoutes);

// Reports - with caching and rate limiting
router.use('/reports', adminSecret, reportRateLimiter, reportRoutes);

export default router;
