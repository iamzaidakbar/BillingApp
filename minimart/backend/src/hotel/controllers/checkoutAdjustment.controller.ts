import { Request, Response } from 'express';
import { AuthRequest } from '../../types/auth.types';
import checkoutAdjustmentService from '../services/checkoutAdjustment.service';

/**
 * Apply manual adjustment during checkout (discount or adjustment)
 * ONLY allowed for ACTIVE bookings
 */
export async function applyManualAdjustment(req: Request, res: Response): Promise<void> {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.admin) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Admin authentication required',
      });
      return;
    }

    const { bookingId, adjustmentType, value, mode, direction, reason } = req.body;

    // Validation
    if (!bookingId || !adjustmentType || value === undefined || !mode || !reason) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Missing required fields: bookingId, adjustmentType, value, mode, reason',
      });
      return;
    }

    if (!['discount', 'adjustment'].includes(adjustmentType)) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'adjustmentType must be "discount" or "adjustment"',
      });
      return;
    }

    if (!['flat', 'percentage'].includes(mode)) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'mode must be "flat" or "percentage"',
      });
      return;
    }

    if (typeof value !== 'number' || value < 0) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'value must be a positive number',
      });
      return;
    }

    if (mode === 'percentage' && value > 100) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Percentage value cannot exceed 100',
      });
      return;
    }

    if (reason.trim().length < 5) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Reason must be at least 5 characters',
      });
      return;
    }

    const ipAddress = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const booking = await checkoutAdjustmentService.applyManualAdjustment(
      {
        bookingId,
        adjustmentType,
        value,
        mode,
        direction, // Include direction for adjustment type
        reason: reason.trim(),
      },
      {
        performedBy: authReq.admin.adminId,
        ipAddress: Array.isArray(ipAddress) ? ipAddress[0] : ipAddress,
      }
    );

    res.status(200).json({
      success: true,
      data: booking,
      message: 'Manual adjustment applied successfully',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to apply manual adjustment';
    const statusCode = message.includes('not found') ? 404 : message.includes('active') ? 400 : 500;
    res.status(statusCode).json({
      success: false,
      error: 'Server Error',
      message,
    });
  }
}

export default {
  applyManualAdjustment,
};

