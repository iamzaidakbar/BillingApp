import { Request, Response } from 'express';
import Admin from '../models/Admin';
import { AuthRequest } from '../types/auth.types';

export const navbarPreferencesController = {
  /**
   * GET /api/user/navbar-preferences
   * Get user's navbar preferences
   */
  async getPreferences(req: Request, res: Response): Promise<void> {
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

      const admin = await Admin.findById(adminId).select('navbarPreferences');
      if (!admin) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Admin user not found',
        });
        return;
      }

      // Return preferences with defaults
      const preferences = admin.navbarPreferences || {};
      res.json({
        success: true,
        data: {
          openOnHover: preferences.openOnHover ?? false, // Default to false (click mode)
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch navbar preferences';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * PUT /api/user/navbar-preferences
   * Update user's navbar preferences
   */
  async updatePreferences(req: Request, res: Response): Promise<void> {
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

      const { openOnHover } = req.body;

      // Validate input
      if (typeof openOnHover !== 'boolean' && openOnHover !== undefined) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'openOnHover must be a boolean',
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

      // Update preferences (merge with existing)
      if (!admin.navbarPreferences) {
        admin.navbarPreferences = {};
      }

      if (openOnHover !== undefined) {
        admin.navbarPreferences.openOnHover = openOnHover;
      }

      await admin.save();

      res.json({
        success: true,
        data: {
          openOnHover: admin.navbarPreferences.openOnHover ?? false,
        },
        message: 'Navbar preferences updated successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update navbar preferences';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default navbarPreferencesController;
