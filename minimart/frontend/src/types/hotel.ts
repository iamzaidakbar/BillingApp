// Hotel module types

export interface Customer {
  _id: string;
  fullName: string;
  phone: string;
  email?: string;
  adhaarNumber: string;
  address?: string;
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

export interface Booking {
  _id: string;
  customerId: Customer | string;
  roomId: Room | string;
  checkInDate: string;
  checkOutDate?: string;
  reasonForVisit?: string;
  numberOfGuests: number;
  idProofType: IdProofType;
  idProofNumber: string;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CheckInDTO {
  customerId?: string;
  customerData?: CreateCustomerDTO;
  roomId: string;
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

