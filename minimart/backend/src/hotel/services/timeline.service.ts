import Room from '../models/Room';
import Booking from '../models/Booking';
import { IBookingDocument } from '../../types/hotel.types';

export interface TimelineBooking {
  customerName: string;
  checkInDate: Date;
  checkOutDate: Date | null;
  status: 'active' | 'completed';
  bookingId: string;
}

export interface TimelineRoom {
  roomId: string;
  roomNumber: string;
  type: string;
  status: string;
  bookings: TimelineBooking[];
}

export const timelineService = {
  /**
   * Get timeline data for all rooms with their bookings
   */
  async getTimeline(): Promise<TimelineRoom[]> {
    // Get all rooms
    const rooms = await Room.find().sort({ roomNumber: 1 }).lean();

    // Get all bookings (active and completed)
    const bookings = await Booking.find()
      .populate('customerId', 'fullName')
      .populate('roomId', 'roomNumber type')
      .sort({ checkInDate: 1 })
      .lean() as any[];

    // Group bookings by room
    const roomsWithBookings: TimelineRoom[] = rooms.map((room) => {
      const roomBookings = bookings
        .filter((booking) => {
          const roomId = typeof booking.roomId === 'object' ? booking.roomId._id.toString() : booking.roomId.toString();
          return roomId === room._id.toString();
        })
        .map((booking) => {
          const customer = typeof booking.customerId === 'object' ? booking.customerId : null;
          return {
            customerName: customer?.fullName || 'Unknown',
            checkInDate: new Date(booking.checkInDate),
            checkOutDate: booking.checkOutDate ? new Date(booking.checkOutDate) : null,
            status: booking.checkOutDate ? ('completed' as const) : ('active' as const),
            bookingId: booking._id.toString(),
          };
        })
        .sort((a, b) => a.checkInDate.getTime() - b.checkInDate.getTime());

      return {
        roomId: room._id.toString(),
        roomNumber: room.roomNumber,
        type: room.type,
        status: room.status,
        bookings: roomBookings,
      };
    });

    return roomsWithBookings;
  },
};

export default timelineService;

