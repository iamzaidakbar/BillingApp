import { Router } from 'express';
import saleController from '../controllers/sale.controller';
import { validateObjectId } from '../middleware/validateObjectId';
import { requireRole } from '../middleware/authorize';

const router = Router();

/**
 * @route   GET /api/sales
 * @desc    Get all sales with pagination
 * @access  Protected (Admin/Staff)
 * @query   page - Page number (default: 1)
 * @query   limit - Items per page (default: 50)
 * @query   startDate - Filter by start date
 * @query   endDate - Filter by end date
 */
router.get('/', requireRole(['admin', 'staff']), saleController.getAll);

/**
 * @route   GET /api/sales/:id
 * @desc    Get a single sale by ID
 * @access  Protected (Admin/Staff)
 */
router.get('/:id', requireRole(['admin', 'staff']), validateObjectId('id'), saleController.getById);

/**
 * @route   POST /api/sales
 * @desc    Create a new sale (staff can process sales at POS)
 * @access  Protected (Admin/Staff)
 * @body    { items: [{ itemId: string, qty: number }], paymentMethod: string, discount?: number }
 */
router.post('/', requireRole(['admin', 'staff']), saleController.create);

export default router;
