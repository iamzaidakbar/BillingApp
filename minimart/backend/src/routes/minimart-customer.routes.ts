import { Router } from 'express';
import minimartCustomerController from '../controllers/minimart-customer.controller';
import { validateObjectId } from '../middleware/validateObjectId';

const router = Router();

/**
 * @route   POST /api/minimart/customers/create
 * @desc    Create a new MiniMart customer
 * @access  Protected (JWT)
 */
router.post('/create', minimartCustomerController.create);

/**
 * @route   GET /api/minimart/customers/list
 * @desc    Get all MiniMart customers
 * @access  Protected (JWT)
 */
router.get('/list', minimartCustomerController.list);

/**
 * @route   GET /api/minimart/customers/:id
 * @desc    Get MiniMart customer by ID
 * @access  Protected (JWT)
 */
router.get('/:id', validateObjectId('id'), minimartCustomerController.getById);

/**
 * @route   PUT /api/minimart/customers/:id
 * @desc    Update MiniMart customer
 * @access  Protected (JWT)
 */
router.put('/:id', validateObjectId('id'), minimartCustomerController.update);

/**
 * @route   DELETE /api/minimart/customers/:id
 * @desc    Delete MiniMart customer
 * @access  Protected (JWT)
 */
router.delete('/:id', validateObjectId('id'), minimartCustomerController.delete);

export default router;
