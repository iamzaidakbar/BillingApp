import { Request, Response } from 'express';
import Admin from '../models/Admin';
import { AuthRequest } from '../types/auth.types';

export const favoritesController = {
  /**
   * GET /api/user/favorites
   * Get user's favorite routes
   */
  async getFavorites(req: Request, res: Response): Promise<void> {
    try {
      const adminId = (req as AuthRequest).admin?.adminId;
      if (!adminId) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'User not authenticated',
        });
        return;
      }

      const admin = await Admin.findById(adminId);
      if (!admin) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Admin user not found',
        });
        return;
      }

      res.json({
        success: true,
        data: admin.favorites || [],
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch favorites';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/user/favorites/add
   * Add a route to favorites
   */
  async addFavorite(req: Request, res: Response): Promise<void> {
    try {
      const adminId = (req as AuthRequest).admin?.adminId;
      if (!adminId) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'User not authenticated',
        });
        return;
      }

      const { routeId } = req.body;
      if (!routeId || typeof routeId !== 'string') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'routeId is required and must be a string',
        });
        return;
      }

      // Prevent favoriting dashboard
      if (routeId === '/admin' || routeId === '/admin/') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Dashboard cannot be favorited',
        });
        return;
      }

      const admin = await Admin.findById(adminId);
      if (!admin) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Admin user not found',
        });
        return;
      }

      // Avoid duplicates
      if (!admin.favorites.includes(routeId)) {
        admin.favorites.push(routeId);
        await admin.save();
      }

      res.json({
        success: true,
        data: admin.favorites,
        message: 'Favorite added successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to add favorite';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/user/favorites/remove
   * Remove a route from favorites
   */
  async removeFavorite(req: Request, res: Response): Promise<void> {
    try {
      const adminId = (req as AuthRequest).admin?.adminId;
      if (!adminId) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'User not authenticated',
        });
        return;
      }

      const { routeId } = req.body;
      if (!routeId || typeof routeId !== 'string') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'routeId is required and must be a string',
        });
        return;
      }

      const admin = await Admin.findById(adminId);
      if (!admin) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Admin user not found',
        });
        return;
      }

      // Remove routeId from favorites
      admin.favorites = admin.favorites.filter((fav) => fav !== routeId);
      await admin.save();

      res.json({
        success: true,
        data: admin.favorites,
        message: 'Favorite removed successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to remove favorite';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default favoritesController;

