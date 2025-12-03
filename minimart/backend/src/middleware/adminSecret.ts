import { Request, Response, NextFunction } from 'express';

/**
 * Middleware to validate x-admin-secret header
 * Protects routes that require admin authentication
 */
export const adminSecret = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const adminSecretHeader = req.headers['x-admin-secret'] as string | undefined;
  const expectedSecret = process.env.ADMIN_SECRET;

  // If ADMIN_SECRET is not set in environment, allow all requests (development mode)
  if (!expectedSecret) {
    console.warn('WARNING: ADMIN_SECRET not set. All requests are allowed.');
    next();
    return;
  }

  // Check if header is present
  if (!adminSecretHeader) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Missing x-admin-secret header',
    });
    return;
  }

  // Validate the secret
  if (adminSecretHeader !== expectedSecret) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Invalid admin secret',
    });
    return;
  }

  next();
};

export default adminSecret;

