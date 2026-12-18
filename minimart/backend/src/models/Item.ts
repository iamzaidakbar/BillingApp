import mongoose, { Schema } from 'mongoose';
import { IItemDocument } from '../types/item.types';

const ItemSchema = new Schema<IItemDocument>(
  {
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      min: [0, 'Unit price cannot be negative'],
    },
    taxRate: {
      type: Number,
      default: 0,
      min: [0, 'Tax rate cannot be negative'],
      max: [100, 'Tax rate cannot exceed 100'],
    },
    sku: {
      type: String,
      trim: true,
      sparse: true,
    },
    imageUrl: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    stockLevel: {
      type: Number,
      default: 0,
      min: [0, 'Stock level cannot be negative'],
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

// Index for category filtering
ItemSchema.index({ categoryId: 1 });
ItemSchema.index({ sku: 1 });

const Item = mongoose.model<IItemDocument>('Item', ItemSchema);

export default Item;

