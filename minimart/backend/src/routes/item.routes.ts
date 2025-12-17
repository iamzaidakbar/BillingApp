import { Router } from 'express';
import itemController from '../controllers/item.controller';
import { validateObjectId } from '../middleware/validateObjectId';
import { requireAdmin, requireRole } from '../middleware/authorize';

const router = Router();

/**
 * @route   GET /api/items
 * @desc    Get all items
 * @access  Protected (Admin/Staff)
 * @query   categoryId - Filter by category ID
 * @query   activeOnly - Filter active items only
 * @query   populate - Include category data (default: true)
 */
router.get('/', requireRole(['admin', 'staff']), itemController.getAll);

/**
 * @route   GET /api/items/:id
 * @desc    Get a single item by ID
 * @access  Protected (Admin/Staff)
 * @query   populate - Include category data (default: true)
 */
router.get('/:id', requireRole(['admin', 'staff']), validateObjectId('id'), itemController.getById);

/**
 * @route   POST /api/items
 * @desc    Create a new item
 * @access  Protected (Admin only)
 * @body    { name: string, categoryId: string, unitPrice: number, taxRate?: number, sku?: string, stockLevel?: number }
 */
router.post('/', requireAdmin, itemController.create);

/**
 * @route   PUT /api/items/:id
 * @desc    Update an item
 * @access  Protected (Admin only)
 * @body    { name?: string, categoryId?: string, unitPrice?: number, taxRate?: number, sku?: string, isActive?: boolean, stockLevel?: number }
 */
router.put('/:id', requireAdmin, validateObjectId('id'), itemController.update);

/**
 * @route   DELETE /api/items/:id
 * @desc    Soft delete an item (set isActive = false)
 * @access  Protected (Admin only)
 */
router.delete('/:id', requireAdmin, validateObjectId('id'), itemController.delete);

export default router;
