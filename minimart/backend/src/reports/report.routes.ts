import { Router } from 'express';
import reportController from './report.controller';

const router = Router();

/**
 * @route   GET /api/reports/daily
 * @desc    Get daily sales report
 * @access  Protected (x-admin-secret)
 * @query   date - Report date in YYYY-MM-DD format (default: today)
 */
router.get('/daily', reportController.getDailyReport);

/**
 * @route   GET /api/reports/item-sales
 * @desc    Get item-wise sales report
 * @access  Protected (x-admin-secret)
 * @query   from - Start date in YYYY-MM-DD format (default: 7 days ago)
 * @query   to - End date in YYYY-MM-DD format (default: today)
 * @query   itemId - Filter by specific item ID (optional)
 */
router.get('/item-sales', reportController.getItemSalesReport);

export default router;

