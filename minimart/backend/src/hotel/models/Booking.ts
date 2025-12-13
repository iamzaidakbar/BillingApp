import mongoose, { Schema } from 'mongoose';
import { IBookingDocument, PaymentStatus, IdProofType, BookingStatus } from '../../types/hotel.types';

const BookingSchema = new Schema<IBookingDocument>(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer ID is required'],
      index: true,
    },
    roomId: {
      type: Schema.Types.ObjectId,
      ref: 'Room',
      required: [true, 'Room ID is required'],
      index: true,
    },
    checkInDate: {
      type: Date,
      required: [true, 'Check-in date is required'],
      default: Date.now,
    },
    expectedCheckOutAt: {
      type: Date,
      // Not required for backward compatibility with old bookings
      // But will be required for new bookings via validation in service layer
    },
    intendedNights: {
      type: Number,
      required: true,
      min: [1, 'Intended nights must be at least 1'],
      default: 1,
    },
    nightsCharged: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Nights charged cannot be negative'],
    },
    checkOutDate: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: ['ACTIVE', 'CHECKED_OUT', 'CANCELLED'],
        message: 'Status must be one of: ACTIVE, CHECKED_OUT, CANCELLED',
      },
      default: 'ACTIVE',
      index: true,
    },
    reasonForVisit: {
      type: String,
      trim: true,
    },
    numberOfGuests: {
      type: Number,
      required: [true, 'Number of guests is required'],
      min: [1, 'Number of guests must be at least 1'],
    },
    idProofType: {
      type: String,
      required: [true, 'ID proof type is required'],
      enum: {
        values: ['adhaar', 'voter', 'license'],
        message: 'ID proof type must be one of: adhaar, voter, license',
      },
    },
    idProofNumber: {
      type: String,
      required: [true, 'ID proof number is required'],
      trim: true,
    },
    aadhaarVerified: {
      type: Boolean,
      default: false,
    },
    stayRating: {
      stars: {
        type: Number,
        min: [1, 'Rating must be at least 1'],
        max: [5, 'Rating cannot exceed 5'],
      },
      notes: {
        type: String,
        trim: true,
      },
      ratedAt: {
        type: Date,
      },
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: {
        values: ['unpaid', 'partial', 'paid'],
        message: 'Payment status must be one of: unpaid, partial, paid',
      },
      default: 'unpaid',
    },
    baseRoomCharge: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Base room charge cannot be negative'],
    },
    extraCharges: {
      type: Number,
      required: true,
      default: 0,
      // Can be positive or negative
    },
    posCharges: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'POS charges cannot be negative'],
    },
    totalAmount: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Total amount cannot be negative'],
    },
    amountPaid: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Amount paid cannot be negative'],
    },
    balanceDue: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Balance due cannot be negative'],
    },
    roomCharges: {
      type: [
        {
          customerName: {
            type: String,
            required: true,
            trim: true,
          },
          items: [
            {
              name: { type: String, required: true },
              qty: { type: Number, required: true, min: 1 },
              price: { type: Number, required: true, min: 0 },
              total: { type: Number, required: true, min: 0 },
            },
          ],
          total: {
            type: Number,
            required: true,
            min: [0, 'Charge total cannot be negative'],
          },
          date: {
            type: Date,
            required: true,
            default: Date.now,
          },
        },
      ],
      default: [],
    },
    miniMartTotal: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'MiniMart total cannot be negative'],
    },
    invoiceCommunication: {
      status: {
        type: String,
        enum: ['pending', 'sent', 'failed', 'resent'],
        default: 'pending',
      },
      sentVia: {
        type: String,
        enum: ['whatsapp', 'email', null],
        default: null,
      },
      sentAt: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Indexes (customerId and roomId already have index: true in schema definition above)
BookingSchema.index({ checkInDate: 1 });
BookingSchema.index({ paymentStatus: 1 });
BookingSchema.index({ checkOutDate: 1 });
BookingSchema.index({ status: 1 });

const Booking = mongoose.model<IBookingDocument>('Booking', BookingSchema);

export default Booking;

