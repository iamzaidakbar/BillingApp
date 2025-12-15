import { Types } from 'mongoose';
import { IBookingDocument } from '../../types/hotel.types';

/**
 * Normalize rooms on a booking to an array of ObjectIds.
 * - Prefers roomIds (multi-room support)
 * - Falls back to legacy roomId (single room)
 */
export function getRoomIds(booking: IBookingDocument): Types.ObjectId[] {
  if (Array.isArray(booking.roomIds) && booking.roomIds.length > 0) {
    return booking.roomIds;
  }

  if (booking.roomId) {
    return [booking.roomId];
  }

  return [];
}
