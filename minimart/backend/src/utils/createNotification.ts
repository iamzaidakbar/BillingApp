import Notification, { NotificationType, NotificationSeverity } from '../models/Notification';

export interface CreateNotificationData {
  bookingId?: string;
  roomId?: string;
  itemId?: string;
  saleId?: string;
  quantities?: number;
  [key: string]: any;
}

/**
 * Create a notification
 */
export async function createNotification(
  type: NotificationType,
  message: string,
  severity: NotificationSeverity = 'info',
  data: CreateNotificationData = {}
): Promise<void> {
  try {
    await Notification.create({
      type,
      message,
      severity,
      data,
      isRead: false,
    });
  } catch (error) {
    // Log error but don't throw - notifications shouldn't break main functionality
    console.error('Failed to create notification:', error);
  }
}

/**
 * Create multiple notifications in bulk
 */
export async function createNotifications(
  notifications: Array<{
    type: NotificationType;
    message: string;
    severity?: NotificationSeverity;
    data?: CreateNotificationData;
  }>
): Promise<void> {
  try {
    await Notification.insertMany(
      notifications.map((n) => ({
        type: n.type,
        message: n.message,
        severity: n.severity || 'info',
        data: n.data || {},
        isRead: false,
      }))
    );
  } catch (error) {
    console.error('Failed to create notifications:', error);
  }
}

export default createNotification;

