import cron from 'node-cron';
import Booking from '../models/Booking';
import Room from '../models/Room';
import createNotification from '../../utils/createNotification';

/**
 * Nightly Room Charge Generator
 * Runs every day at 00:00 (midnight)
 * 
 * CORRECT BILLING RULE:
 * - Charges ONLY per actual night stayed
 * - NEVER charges more than intendedNights
 * - NEVER charges twice for the same night
 * - Charges only when night boundary is crossed
 */
export async function processNightlyCharges(): Promise<void> {
  try {
    console.log('[CRON] Starting nightly room charge processing...');
    const now = new Date();
    
    // Find all active bookings (checkOutDate is null)
    const activeBookings = await Booking.find({
      checkOutDate: null, // Only active bookings
    })
      .populate('roomId')
      .populate('customerId', 'fullName')
      .lean() as any[];

    console.log(`[CRON] Found ${activeBookings.length} active bookings`);

    for (const booking of activeBookings) {
      try {
        // Skip if booking doesn't have required fields (old bookings)
        if (!booking.expectedCheckOutAt || !booking.intendedNights || booking.nightsCharged === undefined) {
          console.warn(`[CRON] Skipping booking ${booking._id} - missing expectedCheckOutAt/intendedNights/nightsCharged`);
          continue;
        }

        const room = booking.roomId;
        const customer = booking.customerId;
        
        if (!room || !room.pricePerNight) {
          console.warn(`[CRON] Skipping booking ${booking._id} - invalid room data`);
          continue;
        }

        const checkInDate = new Date(booking.checkInDate);
        const expectedCheckOutAt = new Date(booking.expectedCheckOutAt);
        const nightsCharged = booking.nightsCharged || 0;
        const intendedNights = booking.intendedNights || 1;
        const roomPricePerNight = room.pricePerNight;
        const bookingId = booking._id.toString();

        // SAFETY CHECK 1: Don't charge if already charged all intended nights
        if (nightsCharged >= intendedNights) {
          console.log(`[CRON] Skipping booking ${bookingId} - already charged all ${intendedNights} nights`);
          continue;
        }

        // SAFETY CHECK 2: Don't charge if past expected checkout
        if (now >= expectedCheckOutAt) {
          console.log(`[CRON] Skipping booking ${bookingId} - past expected checkout date`);
          continue;
        }

        // Calculate how many nights have actually passed since check-in
        // A "night" is an overnight stay (check-in day → next day)
        const diffTime = now.getTime() - checkInDate.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        const nightsPassed = Math.max(0, diffDays);

        // SAFETY CHECK 3: Only charge if we've crossed at least one night boundary
        if (nightsPassed <= 0) {
          console.log(`[CRON] Skipping booking ${bookingId} - no nights have passed yet`);
          continue;
        }

        // Calculate how many nights should be charged (up to intendedNights)
        const nightsToCharge = Math.min(nightsPassed, intendedNights);
        const nightsNeeded = nightsToCharge - nightsCharged;

        // SAFETY CHECK 4: Only charge if there are nights that need charging
        if (nightsNeeded <= 0) {
          console.log(`[CRON] Skipping booking ${bookingId} - all passed nights already charged (${nightsCharged}/${nightsPassed})`);
          continue;
        }

        // Charge for the nights that have passed but haven't been charged yet
        // Update baseRoomCharge and totalAmount using simple financial model
        const additionalCharge = nightsNeeded * roomPricePerNight;
        
        // Get current booking to calculate new totals
        const currentBooking = await Booking.findById(bookingId);
        if (!currentBooking) {
          console.log(`[CRON] Booking ${bookingId} not found, skipping`);
          continue;
        }

        const newBaseRoomCharge = (currentBooking.baseRoomCharge || 0) + additionalCharge;
        const newTotalAmount = newBaseRoomCharge + (currentBooking.extraCharges || 0) + (currentBooking.posCharges || 0);
        const newBalanceDue = newTotalAmount - (currentBooking.amountPaid || 0);

        // Update booking: increment nightsCharged and update financial fields
        await Booking.findByIdAndUpdate(bookingId, {
          $inc: { nightsCharged: nightsNeeded },
          $set: {
            baseRoomCharge: newBaseRoomCharge,
            totalAmount: newTotalAmount,
            balanceDue: newBalanceDue,
          },
        });

        // Create notification
        await createNotification(
          'nightly_charge',
          `Nightly charge ₹${additionalCharge.toLocaleString()} added for Room ${room.roomNumber} (${nightsNeeded} night(s)). Guest: ${customer?.fullName || 'N/A'}.`,
          'info',
          {
            bookingId,
            roomId: room._id.toString(),
          }
        );

        console.log(`[CRON] Added nightly charge for booking ${bookingId} - ${nightsNeeded} night(s), Total: ₹${newTotalAmount.toLocaleString()}`);
      } catch (error) {
        console.error(`[CRON] Error processing booking ${booking._id}:`, error);
      }
    }

    console.log('[CRON] Nightly room charge processing completed');
  } catch (error) {
    console.error('[CRON] Error in nightly charge processing:', error);
  }
}

/**
 * Payment Reminder Generator
 * Runs every day at 10:00 AM
 */
export async function processPaymentReminders(): Promise<void> {
  try {
    console.log('[CRON] Starting payment reminder processing...');
    const now = new Date();

    // Find bookings with pending payments
    const bookings = await Booking.find({
      checkOutDate: null, // Active bookings only
    })
      .populate('roomId', 'roomNumber')
      .populate('customerId', 'fullName')
      .lean() as any[];

    let reminderCount = 0;

    for (const booking of bookings) {
      try {
        // Use simple financial model: balanceDue directly from booking
        const balanceAfter = booking.balanceDue || 0;

        // Only create reminder if balance > 0
        if (balanceAfter > 0) {
          const room = booking.roomId;
          const customer = booking.customerId;
          const bookingId = booking._id.toString();

          await createNotification(
            'payment_pending',
            `Payment Pending: Room ${room?.roomNumber || 'N/A'} (₹${balanceAfter.toLocaleString()}). Guest: ${customer?.fullName || 'N/A'}.`,
            'warning',
            {
              bookingId,
              roomId: room?._id?.toString(),
            }
          );

          reminderCount++;
        }
      } catch (error) {
        console.error(`[CRON] Error processing reminder for booking ${booking._id}:`, error);
      }
    }

    console.log(`[CRON] Created ${reminderCount} payment reminders`);
  } catch (error) {
    console.error('[CRON] Error in payment reminder processing:', error);
  }
}

/**
 * Initialize cron jobs
 */
export function initializeCronJobs(): void {
  // Nightly charge: Every day at 00:00 (midnight)
  cron.schedule('0 0 * * *', async () => {
    await processNightlyCharges();
  });

  // Payment reminders: Every day at 10:00 AM
  cron.schedule('0 10 * * *', async () => {
    await processPaymentReminders();
  });

  console.log('[CRON] Scheduled jobs initialized:');
  console.log('  - Nightly room charges: 00:00 daily');
  console.log('  - Payment reminders: 10:00 daily');
}

export default {
  processNightlyCharges,
  processPaymentReminders,
  initializeCronJobs,
};

