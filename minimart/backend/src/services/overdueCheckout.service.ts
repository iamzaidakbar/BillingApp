import Booking from '../hotel/models/Booking';
import Room from '../hotel/models/Room';
import createNotification from '../utils/createNotification';

/**
 * Check for overdue checkouts and create notifications
 * This should be called periodically (e.g., via cron job or scheduled task)
 */
export async function checkOverdueCheckouts(): Promise<void> {
  try {
    // Find all active bookings (no checkOutDate)
    const activeBookings = await Booking.find({ checkOutDate: null })
      .populate('roomId', 'roomNumber')
      .lean() as any[];

    const now = new Date();

    for (const booking of activeBookings) {
      const checkInDate = new Date(booking.checkInDate);
      const daysSinceCheckIn = Math.floor((now.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));

      // Consider overdue if checked in more than 7 days ago (adjust threshold as needed)
      // Or if there's a scheduled checkout date that has passed
      if (daysSinceCheckIn > 7) {
        const room = booking.roomId;
        const roomNumber = typeof room === 'object' ? room.roomNumber : 'Unknown';

        await createNotification(
          'checkout_overdue',
          `Room ${roomNumber} is overdue for checkout (checked in ${daysSinceCheckIn} days ago).`,
          'danger',
          { bookingId: booking._id.toString(), roomId: room._id?.toString() || '' }
        );
      }
    }
  } catch (error) {
    console.error('Error checking overdue checkouts:', error);
  }
}

export default checkOverdueCheckouts;

