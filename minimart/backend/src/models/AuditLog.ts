import mongoose, { Schema } from 'mongoose';

export interface IAuditLogDocument extends mongoose.Document {
  userId: mongoose.Types.ObjectId; // Who performed the action (Admin/Staff)
  userRole: 'admin' | 'staff'; // Role of the user who performed the action
  action: string; // 'create', 'update', 'delete', 'login', 'logout', etc.
  resourceType: string; // 'Booking', 'Customer', 'Staff', 'Sale', 'Item', 'Category', etc.
  resourceId: mongoose.Types.ObjectId; // ID of the resource that was acted upon
  changes?: {
    before?: any; // Previous state (for update/delete)
    after?: any; // New state (for create/update)
  };
  ipAddress?: string; // IP address of the request
  userAgent?: string; // User agent of the request
  timestamp: Date; // When the action occurred
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLogDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'Admin',
      required: [true, 'User ID is required'],
      index: true,
    },
    userRole: {
      type: String,
      enum: ['admin', 'staff'],
      required: [true, 'User role is required'],
      index: true,
    },
    action: {
      type: String,
      required: [true, 'Action is required'],
      index: true,
    },
    resourceType: {
      type: String,
      required: [true, 'Resource type is required'],
      index: true,
    },
    resourceId: {
      type: Schema.Types.ObjectId,
      required: [true, 'Resource ID is required'],
      index: true,
    },
    changes: {
      type: Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      trim: true,
    },
    userAgent: {
      type: String,
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for common queries
AuditLogSchema.index({ userId: 1, timestamp: -1 });
AuditLogSchema.index({ resourceType: 1, resourceId: 1, timestamp: -1 });
AuditLogSchema.index({ action: 1, timestamp: -1 });
AuditLogSchema.index({ userRole: 1, timestamp: -1 });

const AuditLog = mongoose.model<IAuditLogDocument>('AuditLog', AuditLogSchema);

export default AuditLog;
