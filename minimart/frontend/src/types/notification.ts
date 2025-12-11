export type NotificationType =
  | 'low_stock'
  | 'checkout_overdue'
  | 'cleaning_required'
  | 'room_occupied'
  | 'payment_pending'
  | 'high_sale'
  | 'booking_created'
  | 'booking_completed';

export type NotificationSeverity = 'info' | 'warning' | 'danger';

export interface Notification {
  _id: string;
  type: NotificationType;
  message: string;
  severity: NotificationSeverity;
  data?: {
    bookingId?: string;
    roomId?: string;
    itemId?: string;
    saleId?: string;
    quantities?: number;
    [key: string]: any;
  };
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

