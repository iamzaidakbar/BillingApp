import { Router } from 'express';
import saleController from '../controllers/sale.controller';
import { validateObjectId } from '../middleware/validateObjectId';

const router = Router();

/**
 * @route   GET /api/sales
 * @desc    Get all sales with pagination
 * @access  Protected (x-admin-secret)
 * @query   page - Page number (default: 1)
 * @query   limit - Items per page (default: 50)
 * @query   startDate - Filter by start date
 * @query   endDate - Filter by end date
 */
router.get('/', saleController.getAll);

/**
 * @route   GET /api/sales/:id
 * @desc    Get a single sale by ID
 * @access  Protected (x-admin-secret)
 */
router.get('/:id', validateObjectId('id'), saleController.getById);

/**
 * @route   POST /api/sales
 * @desc    Create a new sale
 * @access  Protected (x-admin-secret)
 * @body    { items: [{ itemId: string, qty: number }], paymentMethod: string, discount?: number }
 */
router.post('/', saleController.create);

export default router;
