import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthRequest, JWTPayload } from '../types/auth.types';
import Admin from '../models/Admin';

const JWT_SECRET: string = process.env.JWT_SECRET || 'fallback-secret-change-in-production';

/**
 * JWT Authentication Middleware
 * Extracts and verifies JWT token from Authorization header
 */
export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Missing Authorization header',
      });
      return;
    }

    // Check if header starts with "Bearer "
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid Authorization header format. Expected: Bearer <token>',
      });
      return;
    }

    // Extract token
    const token = authHeader.substring(7); // Remove "Bearer " prefix

    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Missing token',
      });
      return;
    }

    // Verify token
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;

      // For backward compatibility: if role is not in token, fetch from database
      let role: 'admin' | 'staff' = decoded.role;
      if (!role) {
        const admin = await Admin.findById(decoded.adminId).select('role');
        role = admin?.role || 'admin'; // Default to admin if not found (shouldn't happen)
      }

      // Attach admin info to request
      (req as AuthRequest).admin = {
        adminId: decoded.adminId,
        username: decoded.username,
        role,
      };

      next();
    } catch (jwtError) {
      if (jwtError instanceof jwt.TokenExpiredError) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Token has expired',
        });
        return;
      }

      if (jwtError instanceof jwt.JsonWebTokenError) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Invalid token',
        });
        return;
      }

      throw jwtError;
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      error: 'Server Error',
      message: 'Authentication error',
    });
  }
};

export default authMiddleware;

