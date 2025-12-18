import { Router } from 'express';
import categoryController from '../controllers/category.controller';
import { validateObjectId } from '../middleware/validateObjectId';
import { requireAdmin, requireRole } from '../middleware/authorize';

const router = Router();

/**
 * @route   GET /api/categories
 * @desc    Get all categories
 * @access  Protected (Admin/Staff)
 * @query   activeOnly - Filter active categories only
 */
router.get('/', requireRole(['admin', 'staff']), categoryController.getAll);

/**
 * @route   GET /api/categories/:id
 * @desc    Get a single category by ID
 * @access  Protected (Admin/Staff)
 */
router.get('/:id', requireRole(['admin', 'staff']), validateObjectId('id'), categoryController.getById);

/**
 * @route   POST /api/categories
 * @desc    Create a new category
 * @access  Protected (Admin only)
 * @body    { name: string, order?: number }
 */
router.post('/', requireAdmin, categoryController.create);

/**
 * @route   PUT /api/categories/:id
 * @desc    Update a category
 * @access  Protected (Admin only)
 * @body    { name?: string, order?: number, isActive?: boolean }
 */
router.put('/:id', requireAdmin, validateObjectId('id'), categoryController.update);

/**
 * @route   DELETE /api/categories/:id
 * @desc    Soft delete a category (set isActive = false)
 * @access  Protected (Admin only)
 */
router.delete('/:id', requireAdmin, validateObjectId('id'), categoryController.delete);

export default router;
