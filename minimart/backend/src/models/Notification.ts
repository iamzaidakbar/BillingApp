import mongoose, { Schema } from 'mongoose';

export type NotificationType =
  | 'low_stock'
  | 'checkout_overdue'
  | 'cleaning_required'
  | 'room_occupied'
  | 'high_sale'
  | 'booking_created'
  | 'booking_completed';

export type NotificationSeverity = 'info' | 'warning' | 'danger';

export interface INotification {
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
}

export interface INotificationDocument extends INotification, mongoose.Document {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotificationDocument>(
  {
    type: {
      type: String,
      required: [true, 'Notification type is required'],
      enum: {
        values: [
          'low_stock',
          'checkout_overdue',
          'cleaning_required',
          'room_occupied',
          'high_sale',
          'booking_created',
          'booking_completed',
        ],
        message: 'Invalid notification type',
      },
      index: true,
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
    },
    severity: {
      type: String,
      required: [true, 'Notification severity is required'],
      enum: {
        values: ['info', 'warning', 'danger'],
        message: 'Invalid notification severity',
      },
      default: 'info',
      index: true,
    },
    data: {
      type: Schema.Types.Mixed,
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
NotificationSchema.index({ createdAt: -1 });
NotificationSchema.index({ isRead: 1, createdAt: -1 });
NotificationSchema.index({ type: 1, isRead: 1 });
// Compound index for checking duplicate overdue checkout notifications
NotificationSchema.index({ type: 1, 'data.bookingId': 1, isRead: 1 });

const Notification = mongoose.model<INotificationDocument>('Notification', NotificationSchema);

export default Notification;

