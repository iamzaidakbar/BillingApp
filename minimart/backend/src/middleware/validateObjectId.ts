import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';

/**
 * Middleware to validate MongoDB ObjectId in request params
 * Returns 400 error for invalid ObjectIds instead of letting it fail as 500
 */
export const validateObjectId = (paramName: string = 'id') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const id = req.params[paramName];
    
    if (!id) {
      next();
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: `Invalid ${paramName} format. Must be a valid ObjectId.`,
      });
      return;
    }
    
    next();
  };
};

export default validateObjectId;

