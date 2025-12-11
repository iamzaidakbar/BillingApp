import { Router } from 'express';
import customerController from '../controllers/customer.controller';
import { validateObjectId } from '../../middleware/validateObjectId';

const router = Router();

/**
 * @route   POST /api/hotel/customers/create
 * @desc    Create a new customer
 * @access  Protected (JWT)
 */
router.post('/create', customerController.create);

/**
 * @route   GET /api/hotel/customers/list
 * @desc    Get all customers
 * @access  Protected (JWT)
 */
router.get('/list', customerController.list);

/**
 * @route   GET /api/hotel/customers/:id
 * @desc    Get customer by ID
 * @access  Protected (JWT)
 */
router.get('/:id', validateObjectId('id'), customerController.getById);

/**
 * @route   PUT /api/hotel/customers/:id
 * @desc    Update customer
 * @access  Protected (JWT)
 */
router.put('/:id', validateObjectId('id'), customerController.update);

/**
 * @route   DELETE /api/hotel/customers/:id
 * @desc    Delete customer
 * @access  Protected (JWT)
 */
router.delete('/:id', validateObjectId('id'), customerController.delete);

export default router;

