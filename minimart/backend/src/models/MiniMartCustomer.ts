import mongoose, { Schema } from 'mongoose';
import { IMiniMartCustomerDocument } from '../types/minimart.types';
import { validatePhone, normalizePhone } from '../hotel/utils/validators';

const MiniMartCustomerSchema = new Schema<IMiniMartCustomerDocument>(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
    },
    address: {
      type: String,
      trim: true,
    },
    totalOrders: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalSpent: {
      type: Number,
      default: 0,
      min: 0,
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

// Pre-save validation hooks
MiniMartCustomerSchema.pre('save', function (next) {
  // Normalize phone
  if (this.isModified('phone')) {
    // Skip validation for temporary POS customer phone numbers
    if (this.phone && this.phone.startsWith('TEMP-')) {
      // Keep as-is for temporary values
    } else {
      this.phone = normalizePhone(this.phone);
      
      // Validate phone format
      const phoneValidation = validatePhone(this.phone);
      if (!phoneValidation.valid) {
        return next(new Error(phoneValidation.message));
      }
    }
  }

  next();
});

// Index for phone lookup
MiniMartCustomerSchema.index({ phone: 1 });
MiniMartCustomerSchema.index({ fullName: 1 });

const MiniMartCustomer = mongoose.model<IMiniMartCustomerDocument>('MiniMartCustomer', MiniMartCustomerSchema);

export default MiniMartCustomer;
