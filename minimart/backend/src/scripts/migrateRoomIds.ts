import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import Booking from '../hotel/models/Booking';
import { IBookingDocument } from '../types/hotel.types';

async function migrateRoomIds() {
  try {
    await connectDB();
    console.log('✅ Connected to MongoDB');

    const cursor = Booking.find().cursor();
    let processed = 0;
    let updated = 0;

    for await (const booking of cursor as AsyncIterable<IBookingDocument>) {
      processed += 1;

      const hasRoomIds = Array.isArray(booking.roomIds) && booking.roomIds.length > 0;
      const hasRoomId = !!booking.roomId;

      // Idempotent rule: only set roomIds when it's empty and roomId exists
      if (!hasRoomIds && hasRoomId) {
        booking.roomIds = [booking.roomId as any];
        await booking.save();
        updated += 1;
      }
    }

    console.log(`✅ Migration complete. Processed: ${processed}, Updated: ${updated}`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error migrating roomIds:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

if (require.main === module) {
  migrateRoomIds();
}

export { migrateRoomIds };
