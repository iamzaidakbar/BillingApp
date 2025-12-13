import { Router } from 'express';
import purchaseController from '../controllers/purchase.controller';

const router = Router();

/**
 * @route   GET /api/minimart/purchases
 * @desc    Get all purchases
 * @access  Private (Admin)
 */
router.get('/', purchaseController.getAll);

/**
 * @route   GET /api/minimart/purchases/:id
 * @desc    Get purchase by ID
 * @access  Private (Admin)
 */
router.get('/:id', purchaseController.getById);

/**
 * @route   GET /api/minimart/purchases/customer/:customerId
 * @desc    Get purchases by customer ID
 * @access  Private (Admin)
 */
router.get('/customer/:customerId', purchaseController.getByCustomerId);

export default router;
