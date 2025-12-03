import { Router } from 'express';
import categoryController from '../controllers/category.controller';

const router = Router();

/**
 * @route   GET /api/categories
 * @desc    Get all categories
 * @access  Protected (x-admin-secret)
 * @query   activeOnly - Filter active categories only
 */
router.get('/', categoryController.getAll);

/**
 * @route   GET /api/categories/:id
 * @desc    Get a single category by ID
 * @access  Protected (x-admin-secret)
 */
router.get('/:id', categoryController.getById);

/**
 * @route   POST /api/categories
 * @desc    Create a new category
 * @access  Protected (x-admin-secret)
 * @body    { name: string, order?: number }
 */
router.post('/', categoryController.create);

/**
 * @route   PUT /api/categories/:id
 * @desc    Update a category
 * @access  Protected (x-admin-secret)
 * @body    { name?: string, order?: number, isActive?: boolean }
 */
router.put('/:id', categoryController.update);

/**
 * @route   DELETE /api/categories/:id
 * @desc    Soft delete a category (set isActive = false)
 * @access  Protected (x-admin-secret)
 */
router.delete('/:id', categoryController.delete);

export default router;

