// Hotel module types

export interface CustomerRating {
  bookingId: string;
  stars: number;
  notes?: string;
  ratedAt: string;
  roomNumber?: string;
  stayDuration?: number;
}

export interface CustomerData {
  ratings?: CustomerRating[];
  stays?: number;
  totalSpent?: number;
}

export interface Customer {
  _id: string;
  fullName: string;
  phone: string;
  email?: string;
  adhaarNumber: string;
  address?: string;
  customerData?: CustomerData;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCustomerDTO {
  fullName: string;
  phone: string;
  email?: string;
  adhaarNumber: string;
  address?: string;
}

export interface UpdateCustomerDTO {
  fullName?: string;
  phone?: string;
  email?: string;
  adhaarNumber?: string;
  address?: string;
}

export type RoomType = 'single' | 'double' | 'deluxe' | 'family';
export type RoomStatus = 'available' | 'occupied' | 'cleaning' | 'maintenance';

export interface Room {
  _id: string;
  roomNumber: string;
  type: RoomType;
  pricePerNight: number;
  status: RoomStatus;
  occupant?: {
    fullName: string;
    bookingId: string;
  } | null;
  createdAt: string;
  updatedAt: string;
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

export type IdProofType = 'adhaar' | 'voter' | 'license';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid';

export interface RoomChargeItem {
  name: string;
  qty: number;
  price: number;
  total: number;
}

export interface RoomCharge {
  customerName: string;
  items: RoomChargeItem[];
  total: number;
  date: string;
}

export interface LedgerEntry {
  _id?: string;
  date: string;
  type: 'charge' | 'payment' | 'refund';
  description: string;
  amount: number;
  method?: 'cash' | 'upi' | 'card' | 'online';
  balanceAfter: number;
}

export interface StayRating {
  stars: number;
  notes?: string;
  ratedAt?: string;
}

export interface Booking {
  _id: string;
  customerId: Customer | string;
  roomId: Room | string;
  checkInDate: string;
  expectedCheckOutAt?: string;
  intendedNights?: number;
  nightsCharged?: number;
  checkOutDate?: string;
  reasonForVisit?: string;
  numberOfGuests: number;
  idProofType: IdProofType;
  idProofNumber: string;
  aadhaarVerified?: boolean;
  stayRating?: StayRating;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  roomCharges?: RoomCharge[];
  miniMartTotal?: number;
  ledger?: LedgerEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CheckInDTO {
  customerId?: string;
  customerData?: CreateCustomerDTO;
  roomId: string;
  expectedCheckOutAt: Date | string; // REQUIRED: Expected checkout date/time
  reasonForVisit?: string;
  numberOfGuests: number;
  idProofType: IdProofType;
  idProofNumber: string;
}

export interface CheckOutDTO {
  bookingId: string;
  checkOutDate?: string;
}

export type PaymentMethod = 'cash' | 'upi' | 'card';

export interface HotelPayment {
  _id: string;
  bookingId: string;
  method: PaymentMethod;
  amount: number;
  createdAt: string;
}

export interface CreateHotelPaymentDTO {
  bookingId: string;
  method: PaymentMethod;
  amount: number;
}

export interface StayReport {
  _id: string;
  bookingId: string;
  roomNumber: string;
  roomType: RoomType;
  customerName: string;
  customerPhone: string;
  adhaarNumber: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfNights: number;
  reasonForVisit?: string;
  numberOfGuests: number;
  roomTotal: number;
  miniMartTotal: number;
  grandTotal: number;
  createdAt: string;
}

export interface TimelineBooking {
  bookingId: string;
  customerName: string;
  checkInDate: string;
  checkOutDate: string | null;
  nights: number;
  status: 'active' | 'upcoming' | 'completed' | 'overdue' | 'maintenance';
  reasonForVisit?: string;
  color: string;
}

export interface TimelineRoom {
  roomId: string;
  roomNumber: string;
  type: string;
  status: string;
  occupantName?: string;
  bookings: TimelineBooking[];
}

export interface InvoiceData {
  hotelInfo: {
    name: string;
    address: string;
    phone: string;
  };
  shopInfo: {
    name: string;
    address: string;
    phone: string;
  };
  booking: {
    bookingId: string;
    checkInDate: string;
    checkOutDate: string | null;
    numberOfNights: number;
    reasonForVisit?: string;
    numberOfGuests: number;
  };
  room: {
    roomNumber: string;
    type: string;
    pricePerNight: number;
  };
  customer: {
    fullName: string;
    phone: string;
    adhaarNumber: string;
    address?: string;
  };
  roomCharges: Array<{
    date: string;
    nights: number;
    pricePerNight: number;
    total: number;
  }>;
  miniMartCharges: Array<{
    customerName: string;
    date: string;
    items: Array<{
      name: string;
      qty: number;
      price: number;
      total: number;
    }>;
    total: number;
  }>;
  totals: {
    roomTotal: number;
    miniMartTotal: number;
    grandTotal: number;
  };
  ledger?: {
    entries: Array<{
      date: string;
      type: 'charge' | 'payment' | 'refund';
      description: string;
      amount: number;
      method?: string;
      balanceAfter: number;
    }>;
    totalCharges: number;
    totalPayments: number;
    balanceDue: number;
  };
}

export interface HotelStats {
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
  cleaningRooms: number;
  maintenanceRooms: number;
  guestsCheckedInToday: number;
  hotelRevenueToday: number;
  activeBookingsCount: number;
}

