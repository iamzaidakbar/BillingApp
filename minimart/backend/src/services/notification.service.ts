import Notification, { INotificationDocument } from '../models/Notification';

export const notificationService = {
  /**
   * Get all notifications (unread + recent read, limit 100)
   */
  async getAll(limit: number = 100): Promise<INotificationDocument[]> {
    return Notification.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean() as unknown as Promise<INotificationDocument[]>;
  },

  /**
   * Get unread notifications count
   */
  async getUnreadCount(): Promise<number> {
    return Notification.countDocuments({ isRead: false });
  },

  /**
   * Mark notification as read
   */
  async markAsRead(id: string): Promise<INotificationDocument | null> {
    return Notification.findByIdAndUpdate(id, { $set: { isRead: true } }, { new: true });
  },

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(): Promise<{ modifiedCount: number }> {
    const result = await Notification.updateMany({ isRead: false }, { $set: { isRead: true } });
    return { modifiedCount: result.modifiedCount || 0 };
  },

  /**
   * Delete notification
   */
  async delete(id: string): Promise<boolean> {
    const result = await Notification.findByIdAndDelete(id);
    return !!result;
  },

  /**
   * Get notifications with filters
   */
  async getFiltered(filters: {
    type?: string;
    severity?: string;
    isRead?: boolean;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }): Promise<{
    notifications: INotificationDocument[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { type, severity, isRead, startDate, endDate, page = 1, limit = 50 } = filters;
    const skip = (page - 1) * limit;

    const query: any = {};

    if (type) {
      query.type = type;
    }

    if (severity) {
      query.severity = severity;
    }

    if (typeof isRead === 'boolean') {
      query.isRead = isRead;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = startDate;
      }
      if (endDate) {
        query.createdAt.$lte = endDate;
      }
    }

    const [notifications, total] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean() as unknown as Promise<INotificationDocument[]>,
      Notification.countDocuments(query),
    ]);

    return {
      notifications,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  },
};

export default notificationService;

