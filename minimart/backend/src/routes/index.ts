import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth';
import { salesRateLimiter, reportRateLimiter } from '../middleware/rateLimit';
import { staticDataCacheMiddleware, reportCacheMiddleware } from '../middleware/cache';
import authRoutes from './auth.routes';
import categoryRoutes from './category.routes';
import itemRoutes from './item.routes';
import saleRoutes from './sale.routes';
import reportRoutes from '../reports/report.routes';
import hotelRoutes from '../hotel/routes';
import notificationRoutes from './notification.routes';
import favoritesRoutes from './favorites.routes';
import navbarPreferencesRoutes from './navbarPreferences.routes';
import minimartCustomerRoutes from './minimart-customer.routes';
import invoiceRoutes from './invoice.routes';
import purchaseRoutes from './purchase.routes';
import auditLogRoutes from './auditLog.routes';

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
 * Auth routes - public
 */
router.use('/auth', authRoutes);

/**
 * Protected routes - require JWT authentication
 */

// Categories - with caching for GET requests
router.use('/categories', authMiddleware, categoryRoutes);

// Items - with caching for GET requests
router.use('/items', authMiddleware, itemRoutes);

// Sales - with specific rate limiting
router.use('/sales', authMiddleware, salesRateLimiter, saleRoutes);

// Reports - with caching and rate limiting
router.use('/reports', authMiddleware, reportRateLimiter, reportRoutes);

// Hotel module - protected with JWT
router.use('/hotel', authMiddleware, hotelRoutes);

// Notification routes - protected
router.use('/notifications', authMiddleware, notificationRoutes);

// User favorites routes - protected
router.use('/user/favorites', favoritesRoutes);

// User navbar preferences routes - protected
router.use('/user/navbar-preferences', navbarPreferencesRoutes);

// MiniMart customer routes - protected
router.use('/minimart/customers', authMiddleware, minimartCustomerRoutes);

// Invoice routes - protected
router.use('/invoices', authMiddleware, invoiceRoutes);

// Purchase routes - protected
router.use('/minimart/purchases', authMiddleware, purchaseRoutes);

// Audit log routes - protected (Admin only)
router.use('/audit-logs', auditLogRoutes);

export default router;
