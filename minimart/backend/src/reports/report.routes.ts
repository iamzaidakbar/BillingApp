import { Router } from 'express';
import reportController from './report.controller';
import { reportCacheMiddleware } from '../middleware/cache';
import { requireAdmin } from '../middleware/authorize';

const router = Router();

/**
 * @route   GET /api/reports/daily
 * @desc    Get daily sales report
 * @access  Protected (Admin only)
 * @query   date - Report date in YYYY-MM-DD format (default: today)
 * @cache   5 minutes TTL
 */
router.get('/daily', requireAdmin, reportCacheMiddleware, reportController.getDailyReport);

/**
 * @route   GET /api/reports/item-sales
 * @desc    Get item-wise sales report
 * @access  Protected (Admin only)
 * @query   from - Start date in YYYY-MM-DD format (default: 7 days ago)
 * @query   to - End date in YYYY-MM-DD format (default: today)
 * @query   itemId - Filter by specific item ID (optional)
 * @cache   5 minutes TTL
 */
router.get('/item-sales', requireAdmin, reportCacheMiddleware, reportController.getItemSalesReport);

export default router;
