import { Router } from 'express';
import auditLogController from '../controllers/auditLog.controller';
import { authMiddleware } from '../../middleware/auth';
import { validateObjectId } from '../../middleware/validateObjectId';

const router = Router();

// All audit log routes require authentication (admin only)
router.get('/', authMiddleware, auditLogController.getAuditLogs);
router.get('/:id', authMiddleware, validateObjectId('id'), auditLogController.getAuditLogById);

export default router;

