import AuditLog, { IAuditLogDocument } from '../models/AuditLog';
import { Types } from 'mongoose';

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
}

export const auditLogService = {
  /**
   * Log an action to the audit log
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

    return await auditLog.save();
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
