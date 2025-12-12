import { Router } from 'express';
import favoritesController from '../controllers/favorites.controller';
import { authMiddleware } from '../middleware/auth';

const router = Router();

/**
 * @route   GET /api/user/favorites
 * @desc    Get user's favorite routes
 * @access  Protected (JWT)
 */
router.get('/', authMiddleware, favoritesController.getFavorites);

/**
 * @route   POST /api/user/favorites/add
 * @desc    Add a route to favorites
 * @access  Protected (JWT)
 */
router.post('/add', authMiddleware, favoritesController.addFavorite);

/**
 * @route   POST /api/user/favorites/remove
 * @desc    Remove a route from favorites
 * @access  Protected (JWT)
 */
router.post('/remove', authMiddleware, favoritesController.removeFavorite);

export default router;

