import mongoose, { Schema, Document } from 'mongoose';

export type AuditActionType =
  | 'OVERRIDE_CHARGE'
  | 'OVERRIDE_PAYMENT'
  | 'REFUND'
  | 'RATE_CHANGE'
  | 'STATUS_CHANGE'
  | 'LEDGER_OVERRIDE'
  | 'CHECKOUT_MANUAL_ADJUSTMENT';

export type AuditEntityType = 'booking' | 'ledger' | 'payment' | 'invoice';

export interface IAuditLog {
  actionType: AuditActionType;
  entityType: AuditEntityType;
  entityId: mongoose.Types.ObjectId;
  bookingId: mongoose.Types.ObjectId;
  before: Record<string, any>; // Snapshot before override
  after: Record<string, any>; // Snapshot after override
  reason: string; // REQUIRED - reason for override
  performedBy: mongoose.Types.ObjectId; // Admin user ID
  performedAt: Date;
  ipAddress?: string;
}

export interface IAuditLogDocument extends IAuditLog, Document {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AuditLogSchema = new Schema<IAuditLogDocument>(
  {
    actionType: {
      type: String,
      required: [true, 'Action type is required'],
      enum: {
        values: [
          'OVERRIDE_CHARGE',
          'OVERRIDE_PAYMENT',
          'REFUND',
          'RATE_CHANGE',
          'STATUS_CHANGE',
          'LEDGER_OVERRIDE',
          'CHECKOUT_MANUAL_ADJUSTMENT',
        ],
        message: 'Invalid action type',
      },
    },
    entityType: {
      type: String,
      required: [true, 'Entity type is required'],
      enum: {
        values: ['booking', 'ledger', 'payment', 'invoice'],
        message: 'Invalid entity type',
      },
    },
    entityId: {
      type: Schema.Types.ObjectId,
      required: [true, 'Entity ID is required'],
      index: true,
    },
    bookingId: {
      type: Schema.Types.ObjectId,
      required: [true, 'Booking ID is required'],
      ref: 'Booking',
      index: true,
    },
    before: {
      type: Schema.Types.Mixed,
      required: [true, 'Before snapshot is required'],
    },
    after: {
      type: Schema.Types.Mixed,
      required: [true, 'After snapshot is required'],
    },
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      trim: true,
      minlength: [5, 'Reason must be at least 5 characters'],
    },
    performedBy: {
      type: Schema.Types.ObjectId,
      required: [true, 'Performed by is required'],
      ref: 'Admin',
      index: true,
    },
    performedAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    ipAddress: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient querying
AuditLogSchema.index({ bookingId: 1, performedAt: -1 });
AuditLogSchema.index({ performedBy: 1, performedAt: -1 });
AuditLogSchema.index({ actionType: 1, performedAt: -1 });

// Prevent updates and deletes - audit logs are immutable
AuditLogSchema.pre('findOneAndUpdate', function () {
  throw new Error('Audit logs cannot be updated');
});

AuditLogSchema.pre('findOneAndDelete', function () {
  throw new Error('Audit logs cannot be deleted');
});

AuditLogSchema.pre('deleteMany', function () {
  throw new Error('Audit logs cannot be deleted');
});

const AuditLog = mongoose.model<IAuditLogDocument>('AuditLog', AuditLogSchema);

export default AuditLog;

