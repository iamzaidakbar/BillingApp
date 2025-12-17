import { Router } from 'express';
import purchaseController from '../controllers/purchase.controller';
import { requireRole } from '../middleware/authorize';

const router = Router();

/**
 * @route   GET /api/minimart/purchases
 * @desc    Get all purchases
 * @access  Protected (Admin/Staff)
 */
router.get('/', requireRole(['admin', 'staff']), purchaseController.getAll);

/**
 * @route   GET /api/minimart/purchases/:id
 * @desc    Get purchase by ID
 * @access  Protected (Admin/Staff)
 */
router.get('/:id', requireRole(['admin', 'staff']), purchaseController.getById);

/**
 * @route   GET /api/minimart/purchases/customer/:customerId
 * @desc    Get purchases by customer ID
 * @access  Protected (Admin/Staff)
 */
router.get('/customer/:customerId', requireRole(['admin', 'staff']), purchaseController.getByCustomerId);

export default router;
