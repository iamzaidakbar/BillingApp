import mongoose, { Schema } from 'mongoose';
import { ICategoryDocument } from '../types/category.types';

const CategorySchema = new Schema<ICategoryDocument>(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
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

// Index for sorting by order
CategorySchema.index({ order: 1 });

const Category = mongoose.model<ICategoryDocument>('Category', CategorySchema);

export default Category;

