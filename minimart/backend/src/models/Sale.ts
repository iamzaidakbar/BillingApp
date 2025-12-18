import mongoose, { Schema } from 'mongoose';
import { ISaleDocument, ISaleItem, IPayment } from '../types/sale.types';

const SaleItemSchema = new Schema<ISaleItem>(
  {
    itemId: {
      type: Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    qty: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
    },
    unitPrice: {
      type: Number,
      required: true,
    },
    lineTotal: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
);

// Payment schema for split payments
const PaymentSchema = new Schema<IPayment>(
  {
    method: {
      type: String,
      required: true,
      enum: ['CASH', 'UPI', 'CARD', 'WALLET', 'OTHER'],
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Payment amount must be positive'],
    },
    reference: {
      type: String,
      required: false,
      trim: true,
    },
  },
  { _id: false }
);

const SaleSchema = new Schema<ISaleDocument>(
  {
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
    },
    items: {
      type: [SaleItemSchema],
      required: true,
      validate: {
        validator: (items: ISaleItem[]) => items.length > 0,
        message: 'Sale must have at least one item',
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    taxTotal: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    // Primary payment method (kept for backward compatibility)
    paymentMethod: {
      type: String,
      required: [true, 'Payment method is required'],
      enum: ['CASH', 'CARD', 'UPI', 'WALLET', 'OTHER'],
      default: 'CASH',
    },
    // Split payments array
    payments: {
      type: [PaymentSchema],
      default: [],
    },
    // Change given to customer (when overpaid)
    changeGiven: {
      type: Number,
      default: 0,
      min: 0,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      minlength: [2, 'Customer name must be at least 2 characters'],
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

// Index for invoice lookup and date-based queries
SaleSchema.index({ invoiceNumber: 1 });
SaleSchema.index({ createdAt: -1 });

const Sale = mongoose.model<ISaleDocument>('Sale', SaleSchema);

export default Sale;
