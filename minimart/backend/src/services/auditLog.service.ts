import AuditLog, { IAuditLogDocument } from '../models/AuditLog';
import { Types } from 'mongoose';
import createNotification from '../utils/createNotification';

interface LogActionParams {
  userId: string;
  userRole: 'admin' | 'staff';
  action: string;
  resourceType: string;
  resourceId: string;
  changes?: {
    before?: any;
    after?: any;
  };
  ipAddress?: string;
  userAgent?: string;
  createNotification?: boolean; // Optional flag to create notification
}

export const auditLogService = {
  /**
   * Log an action to the audit log
   * Optionally creates a notification for important audit events
   */
  async logAction(params: LogActionParams): Promise<IAuditLogDocument> {
    const auditLog = new AuditLog({
      userId: new Types.ObjectId(params.userId),
      userRole: params.userRole,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: new Types.ObjectId(params.resourceId),
      changes: params.changes || {},
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      timestamp: new Date(),
    });

    const savedLog = await auditLog.save();

    // Create notification for important audit events
    if (params.createNotification !== false) {
      try {
        await this.createAuditNotification(params, savedLog);
      } catch (notifError) {
        // Don't fail audit logging if notification creation fails
        console.error('[AUDIT] Failed to create notification for audit log:', notifError);
      }
    }

    return savedLog;
  },

  /**
   * Create notification based on audit log entry
   */
  async createAuditNotification(params: LogActionParams, auditLog: IAuditLogDocument): Promise<void> {
    // Only create notifications for important hotel booking actions
    if (params.resourceType !== 'HotelBooking') {
      return;
    }

    const action = params.action;
    const changes = params.changes || {};
    const after = changes.after || {};
    const before = changes.before || {};

    let notificationType: 'booking_created' | 'booking_completed' | undefined;
    let message = '';
    let severity: 'info' | 'warning' | 'danger' = 'info';
    const notificationData: any = { bookingId: params.resourceId };

    // Map audit actions to notifications
    switch (action) {
      case 'hotel_checkin':
        notificationType = 'booking_created';
        // Extract room information from the booking data
        let roomInfo = 'Room';
        if (Array.isArray(after.roomIds) && after.roomIds.length > 0) {
          const roomNumbers = after.roomIds
            .map((r: any) => {
              if (typeof r === 'object' && r !== null) {
                return r.roomNumber || r._id || r;
              }
              return r;
            })
            .filter(Boolean);
          roomInfo = roomNumbers.length > 1 ? `Rooms ${roomNumbers.join(', ')}` : `Room ${roomNumbers[0] || ''}`;
        } else if (after.roomId) {
          if (typeof after.roomId === 'object' && after.roomId !== null) {
            roomInfo = `Room ${after.roomId.roomNumber || after.roomId._id || ''}`;
          } else {
            roomInfo = `Room ${after.roomId}`;
          }
        }
        message = `New check-in: ${roomInfo}. ${after.intendedNights || 1} night(s), ₹${(after.totalAmount || 0).toLocaleString()}`;
        severity = 'info';
        break;

      case 'hotel_checkout':
        notificationType = 'booking_completed';
        const nightsStayed = after.nightsCharged || after.intendedNights || 1;
        const totalCharged = after.totalAmount || 0;
        const balancePaid = after.balanceDue === 0 ? 'Fully paid' : `Balance: ₹${(after.balanceDue || 0).toLocaleString()}`;
        message = `Checkout completed. ${nightsStayed} night(s) stayed, Total: ₹${totalCharged.toLocaleString()}, ${balancePaid}`;
        severity = 'info';
        break;

      case 'hotel_adjust_stay':
        const nightsBefore = before.intendedNights || 0;
        const nightsAfter = after.intendedNights || 0;
        const nightsChange = nightsAfter - nightsBefore;
        if (nightsChange !== 0) {
          message = `Stay extended: ${nightsBefore} → ${nightsAfter} night(s). New total: ₹${(after.totalAmount || 0).toLocaleString()}`;
          severity = 'warning';
          notificationData.auditLogId = auditLog._id.toString();
          // Use booking_created type for stay extensions
          notificationType = 'booking_created';
        }
        break;

      case 'hotel_edit_booking':
        const extraChargesChange = (after.extraCharges || 0) - (before.extraCharges || 0);
        const nightsEditChange = (after.intendedNights || 0) - (before.intendedNights || 0);
        
        if (extraChargesChange !== 0 || nightsEditChange !== 0) {
          const changes: string[] = [];
          if (nightsEditChange !== 0) {
            changes.push(`${nightsEditChange > 0 ? '+' : ''}${nightsEditChange} night(s)`);
          }
          if (extraChargesChange !== 0) {
            changes.push(`Extra charges: ₹${extraChargesChange > 0 ? '+' : ''}${extraChargesChange.toLocaleString()}`);
          }
          message = `Booking edited: ${changes.join(', ')}. New total: ₹${(after.totalAmount || 0).toLocaleString()}`;
          severity = 'warning';
          notificationData.auditLogId = auditLog._id.toString();
          notificationType = 'booking_created';
        }
        break;

      case 'hotel_early_checkout':
        const actualNights = after.actualNightsStayed || 0;
        const intendedNights = before.intendedNights || 0;
        message = `Early checkout: ${actualNights} of ${intendedNights} night(s) charged. Total: ₹${(after.totalAmount || 0).toLocaleString()}, Marked as paid`;
        severity = 'warning';
        notificationData.auditLogId = auditLog._id.toString();
        notificationType = 'booking_completed';
        break;

      default:
        // Don't create notification for unknown actions
        return;
    }

    // Only create notification if we have a valid type and message
    if (notificationType && message) {
      await createNotification(
        notificationType,
        message,
        severity,
        notificationData
      );
    }
  },

  /**
   * Get audit logs with filters and pagination
   */
  async getLogs(filters: {
    userId?: string;
    userRole?: 'admin' | 'staff';
    action?: string;
    resourceType?: string;
    resourceId?: string;
    from?: Date;
    to?: Date;
    page?: number;
    limit?: number;
  }): Promise<{
    logs: IAuditLogDocument[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const query: Record<string, any> = {};

    if (filters.userId) {
      query.userId = new Types.ObjectId(filters.userId);
    }

    if (filters.userRole) {
      query.userRole = filters.userRole;
    }

    if (filters.action) {
      query.action = filters.action;
    }

    if (filters.resourceType) {
      query.resourceType = filters.resourceType;
    }

    if (filters.resourceId) {
      query.resourceId = new Types.ObjectId(filters.resourceId);
    }

    if (filters.from || filters.to) {
      query.timestamp = {};
      if (filters.from) {
        query.timestamp.$gte = filters.from;
      }
      if (filters.to) {
        query.timestamp.$lte = filters.to;
      }
    }

    const page = filters.page || 1;
    const limit = filters.limit || 50;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .populate('userId', 'username nickname')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(query),
    ]);

    return {
      logs: logs as unknown as IAuditLogDocument[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  },

  /**
   * Get audit logs for a specific resource
   */
  async getLogsByResource(
    resourceType: string,
    resourceId: string
  ): Promise<IAuditLogDocument[]> {
    return AuditLog.find({
      resourceType,
      resourceId: new Types.ObjectId(resourceId),
    })
      .populate('userId', 'username nickname')
      .sort({ timestamp: -1 })
      .lean() as unknown as Promise<IAuditLogDocument[]>;
  },
};

export default auditLogService;
