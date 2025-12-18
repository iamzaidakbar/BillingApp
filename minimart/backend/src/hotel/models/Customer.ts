import mongoose, { Schema } from 'mongoose';
import { ICustomerDocument } from '../../types/hotel.types';
import { validateAadhaar, validatePhone, normalizeAadhaar, normalizePhone } from '../utils/validators';

const CustomerSchema = new Schema<ICustomerDocument>(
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
      sparse: true, // Allow multiple nulls
    },
    adhaarNumber: {
      type: String,
      required: false,
      trim: true,
      sparse: true, // Allow multiple nulls, but enforce uniqueness when present
      index: true,
    },
    address: {
      type: String,
      trim: true,
    },
    customerData: {
      ratings: [
        {
          bookingId: {
            type: Schema.Types.ObjectId,
            ref: 'Booking',
            required: true,
          },
          stars: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
          },
          notes: {
            type: String,
            trim: true,
            default: '',
          },
          ratedAt: {
            type: Date,
            default: Date.now,
          },
          roomNumber: {
            type: String,
            trim: true,
          },
          stayDuration: {
            type: Number,
            default: 0,
          },
        },
      ],
      stays: {
        type: Number,
        default: 0,
      },
      totalSpent: {
        type: Number,
        default: 0,
      },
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
CustomerSchema.pre('save', function (next) {
  // Normalize Aadhaar and phone (only if provided - Aadhaar is now optional)
  if (this.isModified('adhaarNumber') && this.adhaarNumber) {
    // Skip validation for temporary POS customer Aadhaar numbers
    if (this.adhaarNumber.startsWith('TEMP-')) {
      // Keep as-is for temporary values
    } else {
      this.adhaarNumber = normalizeAadhaar(this.adhaarNumber);
      
      // Validate Aadhaar format (only if provided)
      const aadhaarValidation = validateAadhaar(this.adhaarNumber);
      if (!aadhaarValidation.valid) {
        return next(new Error(aadhaarValidation.message));
      }
    }
  }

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

// Note: phone and adhaarNumber already have index: true in schema definition above
// No need for duplicate index definitions

const Customer = mongoose.model<ICustomerDocument>('Customer', CustomerSchema);

export default Customer;

