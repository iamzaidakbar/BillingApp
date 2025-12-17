import mongoose, { Schema } from 'mongoose';
import { IPurchaseDocument } from '../types/minimart.types';

const PurchaseSchema = new Schema<IPurchaseDocument>(
  {
    saleId: {
      type: Schema.Types.ObjectId,
      ref: 'Sale',
      required: [true, 'Sale ID is required'],
      index: true,
      unique: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'MiniMartCustomer',
      index: true,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    customerPhone: {
      type: String,
      trim: true,
    },
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
      index: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, 'Total amount cannot be negative'],
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: {
        values: ['paid', 'partial', 'unpaid'],
        message: 'Payment status must be one of: paid, partial, unpaid',
      },
      default: 'paid',
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: ['CASH', 'UPI', 'CARD', 'WALLET', 'OTHER'],
      default: 'CASH',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    // Audit trail fields
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
PurchaseSchema.index({ createdAt: -1 });
PurchaseSchema.index({ customerId: 1 });
PurchaseSchema.index({ paymentStatus: 1 });

const Purchase = mongoose.model<IPurchaseDocument>('Purchase', PurchaseSchema);

export default Purchase;
