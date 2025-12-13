import mongoose, { Schema } from 'mongoose';
import { IInvoiceDocument } from '../types/minimart.types';

const InvoiceSchema = new Schema<IInvoiceDocument>(
  {
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Invoice type is required'],
      enum: ['hotel', 'minimart'],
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
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: 0,
    },
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: ['pending', 'sent'],
      default: 'pending',
      index: true,
    },
    referenceId: {
      type: Schema.Types.ObjectId,
      required: [true, 'Reference ID is required'],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
InvoiceSchema.index({ createdAt: -1 });
InvoiceSchema.index({ type: 1, status: 1 });
InvoiceSchema.index({ customerName: 1 });

const Invoice = mongoose.model<IInvoiceDocument>('Invoice', InvoiceSchema);

export default Invoice;
