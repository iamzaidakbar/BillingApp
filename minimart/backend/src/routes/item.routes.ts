import { Router } from 'express';
import itemController from '../controllers/item.controller';
import { validateObjectId } from '../middleware/validateObjectId';

const router = Router();

/**
 * @route   GET /api/items
 * @desc    Get all items
 * @access  Protected (x-admin-secret)
 * @query   categoryId - Filter by category ID
 * @query   activeOnly - Filter active items only
 * @query   populate - Include category data (default: true)
 */
router.get('/', itemController.getAll);

/**
 * @route   GET /api/items/:id
 * @desc    Get a single item by ID
 * @access  Protected (x-admin-secret)
 * @query   populate - Include category data (default: true)
 */
router.get('/:id', validateObjectId('id'), itemController.getById);

/**
 * @route   POST /api/items
 * @desc    Create a new item
 * @access  Protected (x-admin-secret)
 * @body    { name: string, categoryId: string, unitPrice: number, taxRate?: number, sku?: string, stockLevel?: number }
 */
router.post('/', itemController.create);

/**
 * @route   PUT /api/items/:id
 * @desc    Update an item
 * @access  Protected (x-admin-secret)
 * @body    { name?: string, categoryId?: string, unitPrice?: number, taxRate?: number, sku?: string, isActive?: boolean, stockLevel?: number }
 */
router.put('/:id', validateObjectId('id'), itemController.update);

/**
 * @route   DELETE /api/items/:id
 * @desc    Soft delete an item (set isActive = false)
 * @access  Protected (x-admin-secret)
 */
router.delete('/:id', validateObjectId('id'), itemController.delete);

export default router;
