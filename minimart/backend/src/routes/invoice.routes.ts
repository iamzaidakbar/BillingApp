import { Router } from 'express';
import invoiceController from '../controllers/invoice.controller';
import { validateObjectId } from '../middleware/validateObjectId';
import { requireRole } from '../middleware/authorize';

const router = Router();

/**
 * @route   GET /api/invoices/list
 * @desc    Get all invoices
 * @access  Protected (Admin/Staff)
 */
router.get('/list', requireRole(['admin', 'staff']), invoiceController.list);

/**
 * @route   GET /api/invoices/:id
 * @desc    Get invoice by ID
 * @access  Protected (Admin/Staff)
 */
router.get('/:id', requireRole(['admin', 'staff']), validateObjectId('id'), invoiceController.getById);

export default router;
