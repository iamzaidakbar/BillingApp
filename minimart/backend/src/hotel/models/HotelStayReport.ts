import mongoose, { Schema } from 'mongoose';

export interface IHotelStayReport {
  bookingId: mongoose.Types.ObjectId;
  roomNumber: string;
  roomType: string;
  customerName: string;
  customerPhone: string;
  adhaarNumber: string;
  checkInDate: Date;
  checkOutDate: Date;
  numberOfNights: number;
  reasonForVisit?: string;
  numberOfGuests: number;
  roomTotal: number;
  discount?: number; // Total discount applied
  miniMartTotal: number;
  grandTotal: number;
}

export interface IHotelStayReportDocument extends IHotelStayReport, mongoose.Document {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const HotelStayReportSchema = new Schema<IHotelStayReportDocument>(
  {
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking ID is required'],
      index: true,
    },
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      trim: true,
    },
    roomType: {
      type: String,
      required: [true, 'Room type is required'],
      enum: ['single', 'double', 'deluxe', 'family'],
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    customerPhone: {
      type: String,
      required: [true, 'Customer phone is required'],
      trim: true,
    },
    adhaarNumber: {
      type: String,
      required: [true, 'Aadhaar number is required'],
      trim: true,
    },
    checkInDate: {
      type: Date,
      required: [true, 'Check-in date is required'],
    },
    checkOutDate: {
      type: Date,
      required: [true, 'Check-out date is required'],
    },
    numberOfNights: {
      type: Number,
      required: [true, 'Number of nights is required'],
      min: [1, 'Number of nights must be at least 1'],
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
    roomTotal: {
      type: Number,
      required: [true, 'Room total is required'],
      min: [0, 'Room total cannot be negative'],
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
    },
    miniMartTotal: {
      type: Number,
      required: [true, 'MiniMart total is required'],
      default: 0,
      min: [0, 'MiniMart total cannot be negative'],
    },
    grandTotal: {
      type: Number,
      required: [true, 'Grand total is required'],
      min: [0, 'Grand total cannot be negative'],
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
HotelStayReportSchema.index({ checkOutDate: -1 });
HotelStayReportSchema.index({ customerName: 1 });
HotelStayReportSchema.index({ roomNumber: 1 });
HotelStayReportSchema.index({ bookingId: 1 }, { unique: true });

const HotelStayReport = mongoose.model<IHotelStayReportDocument>('HotelStayReport', HotelStayReportSchema);

export default HotelStayReport;

