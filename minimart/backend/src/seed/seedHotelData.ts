/**
 * Hotel Module Seed Data
 * 
 * This file contains dummy data for seeding ONLY hotel-related collections:
 * - Customers
 * - Rooms
 * - Bookings
 * 
 * IMPORTANT: This does NOT touch MiniMart data (Items, Categories, Sales)
 */

import { Types } from 'mongoose';
import { CreateCustomerDTO } from '../types/hotel.types';
import { CreateRoomDTO } from '../types/hotel.types';

// ============================================
// Customer Seed Data
// ============================================

export const customerSeedData: CreateCustomerDTO[] = [
  {
    fullName: 'Aadil Mir',
    phone: '9876543210',
    adhaarNumber: '123412341234',
    address: 'Srinagar, Kashmir',
    email: 'aadil.mir@example.com',
  },
  {
    fullName: 'Rafiq Ahmed',
    phone: '9797979797',
    adhaarNumber: '567856785678',
    address: 'Anantnag, Kashmir',
    email: 'rafiq.ahmed@example.com',
  },
  {
    fullName: 'Zainab Khan',
    phone: '9898989898',
    adhaarNumber: '901290129012',
    address: 'Baramulla, Kashmir',
  },
];

// ============================================
// Room Seed Data
// ============================================

export const roomSeedData: CreateRoomDTO[] = [
  {
    roomNumber: '101',
    type: 'single',
    pricePerNight: 1500,
    status: 'available',
  },
  {
    roomNumber: '102',
    type: 'double',
    pricePerNight: 2500,
    status: 'available',
  },
  {
    roomNumber: '103',
    type: 'deluxe',
    pricePerNight: 3500,
    status: 'occupied',
  },
  {
    roomNumber: '201',
    type: 'single',
    pricePerNight: 1500,
    status: 'maintenance',
  },
  {
    roomNumber: '202',
    type: 'family',
    pricePerNight: 4500,
    status: 'available',
  },
];

// ============================================
// Booking Seed Data (will be created after customers and rooms)
// ============================================

export interface BookingSeedData {
  customerId: Types.ObjectId;
  roomId: Types.ObjectId;
  checkInDate: Date;
  reasonForVisit?: string;
  numberOfGuests: number;
  idProofType: 'adhaar' | 'voter' | 'license';
  idProofNumber: string;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  totalAmount: number;
}

/**
 * Generate booking seed data
 * Creates ONE active booking for room 103 (deluxe, occupied)
 */
export function generateBookingSeedData(
  customerId: Types.ObjectId,
  roomId: Types.ObjectId
): BookingSeedData {
  // Check-in date: yesterday
  const checkInDate = new Date();
  checkInDate.setDate(checkInDate.getDate() - 1);
  checkInDate.setHours(14, 0, 0, 0); // 2 PM check-in

  return {
    customerId,
    roomId,
    checkInDate,
    reasonForVisit: 'Business',
    numberOfGuests: 2,
    idProofType: 'adhaar',
    idProofNumber: '123412341234',
    paymentStatus: 'unpaid',
    totalAmount: 0, // Will be calculated on checkout
  };
}

