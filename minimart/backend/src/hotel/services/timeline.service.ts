import Room from '../models/Room';
import Booking from '../models/Booking';
import { IBookingDocument } from '../../types/hotel.types';

export interface TimelineBooking {
  bookingId: string;
  customerName: string;
  checkInDate: Date;
  checkOutDate: Date | null;
  nights: number;
  status: 'active' | 'upcoming' | 'completed' | 'overdue' | 'maintenance';
  reasonForVisit?: string;
  color: string;
  hasManualOverride?: boolean;
}

export interface TimelineRoom {
  roomId: string;
  roomNumber: string;
  type: string;
  status: string;
  occupantName?: string;
  bookings: TimelineBooking[];
}

export const timelineService = {
  /**
   * Get timeline data for all rooms with their bookings
   */
  async getTimeline(): Promise<TimelineRoom[]> {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    // Get all rooms
    const rooms = await Room.find().sort({ roomNumber: 1 }).lean();

    // Get all bookings (active and completed)
    const bookings = await Booking.find()
      .populate('customerId', 'fullName')
      .populate('roomId', 'roomNumber type')
      .sort({ checkInDate: 1 })
      .lean() as any[];

    // Helper to determine booking status and color
    const getBookingStatus = (checkIn: Date, checkOut: Date | null, roomStatus: string): {
      status: TimelineBooking['status'];
      color: string;
    } => {
      if (roomStatus === 'maintenance') {
        return { status: 'maintenance', color: '#dc2626' };
      }

      // Only mark as completed if checkout date is in the past
      if (checkOut) {
        const checkOutDate = new Date(checkOut);
        checkOutDate.setHours(0, 0, 0, 0);
        if (checkOutDate < now) {
          return { status: 'completed', color: '#9ca3af' };
        }
        // If checkout is in future, treat as active/upcoming based on check-in
      }

      const checkInDate = new Date(checkIn);
      checkInDate.setHours(0, 0, 0, 0);
      const daysSinceCheckIn = Math.floor((now.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));

      if (daysSinceCheckIn > 7) {
        return { status: 'overdue', color: '#f97316' };
      }

      if (checkInDate > now) {
        return { status: 'upcoming', color: '#22c55e' };
      }

      return { status: 'active', color: '#3b82f6' };
    };

    // Helper to calculate nights
    const calculateNights = (checkIn: Date, checkOut: Date | null): number => {
      if (!checkOut) {
        const diffTime = now.getTime() - checkIn.getTime();
        return Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
      }
      const diffTime = checkOut.getTime() - checkIn.getTime();
      return Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
    };

    // Group bookings by room
    const roomsWithBookings: TimelineRoom[] = rooms.map((room) => {
      const roomBookings = bookings
        .filter((booking) => {
          const roomId = typeof booking.roomId === 'object' ? booking.roomId._id.toString() : booking.roomId.toString();
          return roomId === room._id.toString();
        })
        .map((booking) => {
          const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
          const checkIn = new Date(booking.checkInDate);
          const checkOut = booking.checkOutDate ? new Date(booking.checkOutDate) : null;
          const { status, color } = getBookingStatus(checkIn, checkOut, room.status);
          const nights = calculateNights(checkIn, checkOut);

          return {
            bookingId: booking._id.toString(),
            customerName: customer?.fullName || 'Unknown',
            checkInDate: checkIn,
            checkOutDate: checkOut,
            nights,
            status,
            reasonForVisit: booking.reasonForVisit,
            color,
            hasManualOverride: booking.hasManualOverride || false,
          };
        })
        .sort((a, b) => a.checkInDate.getTime() - b.checkInDate.getTime());

      // Get current occupant if room is occupied
      let occupantName: string | undefined;
      if (room.status === 'occupied') {
        const activeBooking = roomBookings.find((b) => !b.checkOutDate);
        if (activeBooking) {
          occupantName = activeBooking.customerName;
        }
      }

      return {
        roomId: room._id.toString(),
        roomNumber: room.roomNumber,
        type: room.type,
        status: room.status,
        occupantName,
        bookings: roomBookings,
      };
    });

    return roomsWithBookings;
  },
};

export default timelineService;

