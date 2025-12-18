import { Router } from 'express';
import auditLogController from '../controllers/auditLog.controller';
import { authMiddleware } from '../middleware/auth';
import { requireAdmin } from '../middleware/authorize';

const router = Router();

/**
 * @route   GET /api/audit-logs
 * @desc    Get audit logs with filters and pagination
 * @access  Protected (Admin only)
 */
router.get('/', authMiddleware, requireAdmin, auditLogController.getAll);

/**
 * @route   GET /api/audit-logs/:resourceType/:resourceId
 * @desc    Get audit logs for a specific resource
 * @access  Protected (Admin only)
 */
router.get('/:resourceType/:resourceId', authMiddleware, requireAdmin, auditLogController.getByResource);

export default router;
