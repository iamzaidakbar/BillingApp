import { Request, Response } from 'express';
import AuditLog from '../../models/AuditLog';
import { Types } from 'mongoose';

/**
 * Get audit logs with filters
 */
export async function getAuditLogs(req: Request, res: Response): Promise<void> {
  try {
    const {
      startDate,
      endDate,
      actionType,
      bookingId,
      performedBy,
      page = '1',
      limit = '50',
    } = req.query;

    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    // Build filter
    const filter: any = {};

    if (startDate || endDate) {
      filter.performedAt = {};
      if (startDate) {
        filter.performedAt.$gte = new Date(startDate as string);
      }
      if (endDate) {
        filter.performedAt.$lte = new Date(endDate as string);
      }
    }

    if (actionType) {
      filter.actionType = actionType;
    }

    if (bookingId) {
      filter.bookingId = new Types.ObjectId(bookingId as string);
    }

    if (performedBy) {
      filter.performedBy = new Types.ObjectId(performedBy as string);
    }

    // Get total count
    const total = await AuditLog.countDocuments(filter);

    // Get audit logs
    const auditLogs = await AuditLog.find(filter)
      .populate('performedBy', 'username')
      .populate('bookingId', '_id')
      .sort({ performedAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    res.status(200).json({
      success: true,
      data: {
        auditLogs,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch audit logs';
    res.status(500).json({
      success: false,
      error: 'Server Error',
      message,
    });
  }
}

/**
 * Get single audit log by ID
 */
export async function getAuditLogById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Invalid audit log ID',
      });
      return;
    }

    const auditLog = await AuditLog.findById(id)
      .populate('performedBy', 'username')
      .populate('bookingId', '_id')
      .lean();

    if (!auditLog) {
      res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Audit log not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: auditLog,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch audit log';
    res.status(500).json({
      success: false,
      error: 'Server Error',
      message,
    });
  }
}

export default {
  getAuditLogs,
  getAuditLogById,
};

