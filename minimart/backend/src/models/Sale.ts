import mongoose, { Schema } from 'mongoose';
import { ISaleDocument, ISaleItem } from '../types/sale.types';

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
    paymentMethod: {
      type: String,
      required: [true, 'Payment method is required'],
      enum: ['CASH', 'CARD', 'UPI', 'OTHER'],
      default: 'CASH',
    },
    customerName: {
      type: String,
      required: false,
      trim: true,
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

