import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../types/auth.types';

/**
 * Authorization Middleware - Require Admin Role
 * Checks if the authenticated user has 'admin' role
 * Returns 403 if not admin
 */
export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authReq = req as AuthRequest;

  if (!authReq.admin) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Authentication required',
    });
    return;
  }

  if (authReq.admin.role !== 'admin') {
    res.status(403).json({
      success: false,
      error: 'Forbidden',
      message: 'Admin access required',
    });
    return;
  }

  next();
};

/**
 * Authorization Middleware - Require Specific Roles
 * Checks if the authenticated user has one of the specified roles
 * @param allowedRoles - Array of allowed roles
 * Returns 403 if user role is not in the allowed roles array
 */
export const requireRole = (allowedRoles: ('admin' | 'staff')[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthRequest;

    if (!authReq.admin) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Authentication required',
      });
      return;
    }

    if (!allowedRoles.includes(authReq.admin.role)) {
      res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: `Access denied. Required roles: ${allowedRoles.join(', ')}`,
      });
      return;
    }

    next();
  };
};

export default { requireAdmin, requireRole };
