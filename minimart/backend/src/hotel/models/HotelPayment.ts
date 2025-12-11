import mongoose, { Schema } from 'mongoose';
import { IHotelPaymentDocument, PaymentMethod } from '../../types/hotel.types';

const HotelPaymentSchema = new Schema<IHotelPaymentDocument>(
  {
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking ID is required'],
      index: true,
    },
    method: {
      type: String,
      required: [true, 'Payment method is required'],
      enum: {
        values: ['cash', 'upi', 'card'],
        message: 'Payment method must be one of: cash, upi, card',
      },
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: [0.01, 'Payment amount must be greater than 0'],
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
HotelPaymentSchema.index({ bookingId: 1 });
HotelPaymentSchema.index({ createdAt: -1 });

const HotelPayment = mongoose.model<IHotelPaymentDocument>('HotelPayment', HotelPaymentSchema);

export default HotelPayment;

