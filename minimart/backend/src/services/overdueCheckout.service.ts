import Booking from '../hotel/models/Booking';
import Room from '../hotel/models/Room';
import Notification from '../models/Notification';
import createNotification from '../utils/createNotification';
import { getRoomIds } from '../hotel/utils/bookingHelpers';

/**
 * Check for overdue checkouts and create notifications
 * A booking is considered overdue if:
 * - expectedCheckOutAt exists and has passed, OR
 * - No expectedCheckOutAt but checked in more than 7 days ago (fallback)
 * 
 * This function will only create a notification if:
 * - The booking is overdue AND
 * - There is no existing notification for this booking (read or unread)
 * 
 * This should be called periodically (e.g., via cron job or scheduled task)
 * or manually via API endpoint
 */
export async function checkOverdueCheckouts(): Promise<void> {
  try {
    // Find all active bookings (no checkOutDate, not cancelled)
    const activeBookings = await Booking.find({
      checkOutDate: null,
      cancelledAt: null,
      status: 'ACTIVE',
    })
      .populate('roomId', 'roomNumber')
      .populate('roomIds', 'roomNumber')
      .lean() as any[];

    const now = new Date();
    const processedBookingIds = new Set<string>();

    for (const booking of activeBookings) {
      // Skip if we already processed this booking
      if (processedBookingIds.has(booking._id.toString())) {
        continue;
      }
      processedBookingIds.add(booking._id.toString());

      let isOverdue = false;
      let overdueReason = '';

      // Primary check: expectedCheckOutAt has passed
      if (booking.expectedCheckOutAt) {
        const expectedCheckOut = new Date(booking.expectedCheckOutAt);
        if (expectedCheckOut < now) {
          isOverdue = true;
          const daysOverdue = Math.floor((now.getTime() - expectedCheckOut.getTime()) / (1000 * 60 * 60 * 24));
          overdueReason = `Expected checkout date passed ${daysOverdue} day${daysOverdue !== 1 ? 's' : ''} ago`;
        }
      } else {
        // Fallback: check if checked in more than 7 days ago
        const checkInDate = new Date(booking.checkInDate);
        const daysSinceCheckIn = Math.floor((now.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
        if (daysSinceCheckIn > 7) {
          isOverdue = true;
          overdueReason = `Checked in ${daysSinceCheckIn} days ago (no expected checkout date set)`;
        }
      }

      if (isOverdue) {
        const bookingId = booking._id.toString();
        
        // Check if any notification already exists for this booking (read or unread)
        const existingNotification = await Notification.findOne({
          type: 'checkout_overdue',
          'data.bookingId': bookingId,
        });

        // Only create notification if one doesn't already exist
        if (!existingNotification) {
          // Get all room numbers for multi-room bookings
          const roomNumbers: string[] = [];
          if (Array.isArray(booking.roomIds) && booking.roomIds.length > 0) {
            booking.roomIds.forEach((r: any) => {
              if (r && typeof r === 'object' && r.roomNumber) {
                roomNumbers.push(r.roomNumber);
              }
            });
          }
          if (roomNumbers.length === 0 && booking.roomId) {
            const room = booking.roomId;
            roomNumbers.push(typeof room === 'object' ? room.roomNumber : 'Unknown');
          }

          const roomLabel = roomNumbers.length > 1
            ? `Rooms ${roomNumbers.join(', ')}`
            : `Room ${roomNumbers[0] || 'Unknown'}`;

          await createNotification(
            'checkout_overdue',
            `${roomLabel} is overdue for checkout. ${overdueReason}.`,
            'danger',
            { bookingId }
          );
        }
      }
    }
  } catch (error) {
    console.error('Error checking overdue checkouts:', error);
  }
}

export default checkOverdueCheckouts;
