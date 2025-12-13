import mongoose, { Schema } from 'mongoose';

export interface ISilentCheckinRequestDocument extends mongoose.Document {
  guestName: string;
  phone: string;
  aadhaar: string;
  address?: string;
  gender?: string;
  noOfGuests: number;
  reason: string;
  createdAt: Date;
  status: 'pending' | 'approved' | 'rejected';
  tempData?: Record<string, any>;
  aadhaarImages?: {
    frontUrl?: string;
    backUrl?: string;
  };
}

const SilentCheckinRequestSchema = new Schema<ISilentCheckinRequestDocument>(
  {
    guestName: {
      type: String,
      required: [true, 'Guest name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    aadhaar: {
      type: String,
      required: [true, 'Aadhaar number is required'],
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      trim: true,
    },
    noOfGuests: {
      type: Number,
      required: [true, 'Number of guests is required'],
      min: 1,
    },
    reason: {
      type: String,
      required: [true, 'Reason for visit is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    tempData: {
      type: Schema.Types.Mixed,
      default: {},
    },
    aadhaarImages: {
      frontUrl: {
        type: String,
        trim: true,
      },
      backUrl: {
        type: String,
        trim: true,
      },
    },
  },
  {
    timestamps: true,
  }
);

const SilentCheckinRequest = mongoose.model<ISilentCheckinRequestDocument>(
  'SilentCheckinRequest',
  SilentCheckinRequestSchema
);

export default SilentCheckinRequest;

