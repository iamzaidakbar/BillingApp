import { Request, Response } from 'express';
import { AuthRequest } from '../../types/auth.types';
import overrideService from '../services/override.service';

/**
 * Override ledger entry amount
 */
export async function overrideLedger(req: Request, res: Response): Promise<void> {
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

    const { bookingId, ledgerEntryId, newAmount, reason } = req.body;

    if (!bookingId || !ledgerEntryId || newAmount === undefined || !reason) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Missing required fields: bookingId, ledgerEntryId, newAmount, reason',
      });
      return;
    }

    if (typeof newAmount !== 'number' || newAmount < 0) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'newAmount must be a positive number',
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
    const booking = await overrideService.overrideLedgerEntry(
      { bookingId, ledgerEntryId, newAmount, reason: reason.trim() },
      {
        performedBy: authReq.admin.adminId,
        ipAddress: Array.isArray(ipAddress) ? ipAddress[0] : ipAddress,
      }
    );

    res.status(200).json({
      success: true,
      data: booking,
      message: 'Ledger entry overridden successfully',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to override ledger entry';
    const statusCode = message.includes('not found') ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      error: 'Server Error',
      message,
    });
  }
}

/**
 * Override room rate
 */
export async function overrideRoomRate(req: Request, res: Response): Promise<void> {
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

    const { bookingId, newPricePerNight, reason } = req.body;

    if (!bookingId || newPricePerNight === undefined || !reason) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Missing required fields: bookingId, newPricePerNight, reason',
      });
      return;
    }

    if (typeof newPricePerNight !== 'number' || newPricePerNight < 0) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'newPricePerNight must be a positive number',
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
    const booking = await overrideService.overrideRoomRate(
      { bookingId, newPricePerNight, reason: reason.trim() },
      {
        performedBy: authReq.admin.adminId,
        ipAddress: Array.isArray(ipAddress) ? ipAddress[0] : ipAddress,
      }
    );

    res.status(200).json({
      success: true,
      data: booking,
      message: 'Room rate overridden successfully',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to override room rate';
    const statusCode = message.includes('not found') ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      error: 'Server Error',
      message,
    });
  }
}

/**
 * Force checkout
 */
export async function forceCheckout(req: Request, res: Response): Promise<void> {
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

    const { bookingId, reason } = req.body;

    if (!bookingId || !reason) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Missing required fields: bookingId, reason',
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
    const booking = await overrideService.forceCheckout(
      bookingId,
      reason.trim(),
      {
        performedBy: authReq.admin.adminId,
        ipAddress: Array.isArray(ipAddress) ? ipAddress[0] : ipAddress,
      }
    );

    res.status(200).json({
      success: true,
      data: booking,
      message: 'Booking force checked out successfully',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to force checkout';
    const statusCode = message.includes('not found') ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      error: 'Server Error',
      message,
    });
  }
}

/**
 * Override payment status
 */
export async function overridePaymentStatus(req: Request, res: Response): Promise<void> {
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

    const { bookingId, newStatus, reason } = req.body;

    if (!bookingId || !newStatus || !reason) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Missing required fields: bookingId, newStatus, reason',
      });
      return;
    }

    if (!['paid', 'unpaid', 'partial'].includes(newStatus)) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'newStatus must be one of: paid, unpaid, partial',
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
    const booking = await overrideService.overridePaymentStatus(
      { bookingId, newStatus, reason: reason.trim() },
      {
        performedBy: authReq.admin.adminId,
        ipAddress: Array.isArray(ipAddress) ? ipAddress[0] : ipAddress,
      }
    );

    res.status(200).json({
      success: true,
      data: booking,
      message: 'Payment status overridden successfully',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to override payment status';
    const statusCode = message.includes('not found') ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      error: 'Server Error',
      message,
    });
  }
}

export default {
  overrideLedger,
  overrideRoomRate,
  // forceCheckout and overridePaymentStatus removed - only checkout adjustments allowed
};

