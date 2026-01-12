import { Document, Types } from 'mongoose';

// ============================================
// Customer Types
// ============================================

export interface ICustomerRating {
  bookingId: Types.ObjectId | string;
  stars: number;
  notes?: string;
  ratedAt: Date;
  roomNumber?: string;
  stayDuration?: number;
}

export interface ICustomerData {
  ratings?: ICustomerRating[];
  stays?: number;
  totalSpent?: number;
}

export interface ICustomer {
  fullName: string;
  phone: string;
  email?: string;
  adhaarNumber?: string;
  address?: string;
  customerData?: ICustomerData;
}

export interface ICustomerDocument extends ICustomer, Document {
  _id: Types.ObjectId;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCustomerDTO {
  fullName: string;
  phone: string;
  email?: string;
  adhaarNumber?: string;
  address?: string;
}

export interface UpdateCustomerDTO {
  fullName?: string;
  phone?: string;
  email?: string;
  adhaarNumber?: string;
  address?: string;
}

// ============================================
// Room Types
// ============================================

export type RoomType = 'single' | 'double' | 'deluxe' | 'family';
export type RoomStatus = 'available' | 'occupied' | 'cleaning' | 'maintenance';

export interface IRoom {
  roomNumber: string;
  type: RoomType;
  pricePerNight: number;
  status: RoomStatus;
}

export interface IRoomDocument extends IRoom, Document {
  _id: Types.ObjectId;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateRoomDTO {
  roomNumber: string;
  type: RoomType;
  pricePerNight: number;
  status?: RoomStatus;
}

export interface UpdateRoomDTO {
  roomNumber?: string;
  type?: RoomType;
  pricePerNight?: number;
  status?: RoomStatus;
}

// ============================================
// Booking Types
// ============================================

export type IdProofType = 'adhaar' | 'voter' | 'license';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid';
export type BookingStatus = 'ACTIVE' | 'CHECKED_OUT' | 'CANCELLED';

export interface IRoomChargeItem {
  name: string;
  qty: number;
  price: number;
  total: number;
}

export interface IRoomCharge {
  customerName: string;
  items: IRoomChargeItem[];
  total: number;
  date: Date;
}


export interface IStayRating {
  stars: number;
  notes?: string;
  ratedAt?: Date;
}

export interface IBooking {
  customerId: Types.ObjectId;
  // New multi-room field: preferred for all new bookings
  roomIds?: Types.ObjectId[];
  // Legacy single-room field kept for backward compatibility.
  // New bookings should still set this (e.g. first room) so old code works.
  roomId: Types.ObjectId;
  checkInDate: Date;
  expectedCheckOutAt: Date;
  intendedNights: number;
  nightsCharged: number;
  actualNightsStayed?: number;
  checkOutDate?: Date;
  isUrgentCheckout?: boolean;
  cancelledAt?: Date;
  cancellationReason?: string;
  status: BookingStatus;
  reasonForVisit?: string;
  numberOfGuests: number;
  idProofType: IdProofType;
  idProofNumber: string;
  aadhaarVerified?: boolean;
  stayRating?: IStayRating;
  paymentStatus: PaymentStatus;
  discount?: number; // Discount per room per night
  baseRoomCharge: number;
  extraCharges: number;
  posCharges: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  roomCharges: IRoomCharge[];
  miniMartTotal: number;
}

export interface IBookingDocument extends IBooking, Document {
  _id: Types.ObjectId;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface CheckInDTO {
  customerId?: string; // Optional if creating new customer
  customerData?: CreateCustomerDTO; // Create customer if customerId not provided
  // New multi-room field. New clients should send this.
  roomIds?: string[];
  // Legacy single-room field for backward compatibility with older clients.
  roomId: string;
  checkInDate?: Date | string; // Optional: Check-in date/time (defaults to current date for backward compatibility)
  expectedCheckOutAt: Date | string; // REQUIRED: Expected checkout date/time
  reasonForVisit?: string;
  numberOfGuests: number;
  idProofType: IdProofType;
  idProofNumber: string;
  discount?: number; // Discount per room per night
}

export interface CheckOutDTO {
  bookingId: string;
  checkOutDate?: Date | string; // Defaults to now if not provided (can be Date or ISO string)
  stayRating?: {
    stars: number;
    notes?: string;
  };
}

// ============================================
// Hotel Payment Types
// ============================================

export type PaymentMethod = 'cash' | 'upi' | 'card';

export interface IHotelPayment {
  bookingId: Types.ObjectId;
  method: PaymentMethod;
  amount: number;
}

export interface IHotelPaymentDocument extends IHotelPayment, Document {
  _id: Types.ObjectId;
  createdAt: Date;
}

export interface CreateHotelPaymentDTO {
  bookingId: string;
  method: PaymentMethod;
  amount: number;
}

export interface AddRoomChargeDTO {
  bookingId: string;
  customerName: string;
  items: Array<{
    name: string;
    qty: number;
    price: number;
    total: number;
  }>;
  total: number;
}

// ============================================
// Silent Check-In Types
// ============================================

export interface ISilentCheckinRequest {
  guestName: string;
  phone: string;
  aadhaar: string;
  address?: string;
  noOfGuests: number;
  reason: string;
  status?: 'pending' | 'approved' | 'rejected';
  tempData?: Record<string, any>;
  aadhaarImages?: {
    frontUrl?: string;
    backUrl?: string;
  };
}

export interface CreateSilentCheckinRequestDTO {
  guestName: string;
  phone: string;
  aadhaar: string;
  address?: string;
  noOfGuests: number;
  reason: string;
}

export interface ApproveSilentCheckinRequestDTO {
  roomId: string;
  expectedCheckOutAt: Date | string; // REQUIRED: Expected checkout date/time
  pricePerNight?: number;
  notes?: string;
}

