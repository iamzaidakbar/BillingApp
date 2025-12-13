import { Router } from 'express';
import invoiceController from '../controllers/invoice.controller';
import { validateObjectId } from '../middleware/validateObjectId';

const router = Router();

/**
 * @route   GET /api/invoices/list
 * @desc    Get all invoices
 * @access  Protected (JWT)
 */
router.get('/list', invoiceController.list);

/**
 * @route   GET /api/invoices/:id
 * @desc    Get invoice by ID
 * @access  Protected (JWT)
 */
router.get('/:id', validateObjectId('id'), invoiceController.getById);

/**
 * @route   PATCH /api/invoices/:id/status
 * @desc    Update invoice status
 * @access  Protected (JWT - Admin only)
 */
router.patch('/:id/status', validateObjectId('id'), invoiceController.updateStatus);

export default router;
