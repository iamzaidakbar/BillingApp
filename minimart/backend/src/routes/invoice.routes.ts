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

export default router;
