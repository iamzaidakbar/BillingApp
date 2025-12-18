import { Router } from 'express';
import navbarPreferencesController from '../controllers/navbarPreferences.controller';
import { authMiddleware } from '../middleware/auth';

const router = Router();

/**
 * @route   GET /api/user/navbar-preferences
 * @desc    Get user's navbar preferences
 * @access  Protected (JWT)
 */
router.get('/', authMiddleware, navbarPreferencesController.getPreferences);

/**
 * @route   PUT /api/user/navbar-preferences
 * @desc    Update user's navbar preferences
 * @access  Protected (JWT)
 */
router.put('/', authMiddleware, navbarPreferencesController.updatePreferences);

export default router;
