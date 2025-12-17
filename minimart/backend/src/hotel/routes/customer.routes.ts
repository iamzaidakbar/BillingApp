import { Router } from 'express';
import customerController from '../controllers/customer.controller';
import { validateObjectId } from '../../middleware/validateObjectId';
import { requireAdmin, requireRole } from '../../middleware/authorize';

const router = Router();

/**
 * @route   POST /api/hotel/customers/create
 * @desc    Create a new customer
 * @access  Protected (Admin only)
 */
router.post('/create', requireAdmin, customerController.create);

/**
 * @route   GET /api/hotel/customers/list
 * @desc    Get all customers
 * @access  Protected (Admin/Staff)
 */
router.get('/list', requireRole(['admin', 'staff']), customerController.list);

/**
 * @route   GET /api/hotel/customers/:id
 * @desc    Get customer by ID
 * @access  Protected (Admin/Staff)
 */
router.get('/:id', requireRole(['admin', 'staff']), validateObjectId('id'), customerController.getById);

/**
 * @route   PUT /api/hotel/customers/:id
 * @desc    Update customer
 * @access  Protected (Admin only)
 */
router.put('/:id', requireAdmin, validateObjectId('id'), customerController.update);

/**
 * @route   DELETE /api/hotel/customers/:id
 * @desc    Delete customer
 * @access  Protected (Admin only)
 */
router.delete('/:id', requireAdmin, validateObjectId('id'), customerController.delete);

export default router;

