/**
 * Hotel Seed Runner Script
 * 
 * This script:
 * 1. Connects to MongoDB
 * 2. Wipes ONLY hotel-related collections (Customers, Rooms, Bookings)
 * 3. Inserts dummy hotel data
 * 4. Does NOT touch MiniMart data (Items, Categories, Sales)
 * 
 * Usage: npm run seed:hotel
 */

// Load environment variables FIRST (before any other imports)
import dotenv from 'dotenv';
import path from 'path';

// Load .env from backend directory (where this script runs from)
// Try multiple paths to ensure we find the .env file
const envPaths = [
  path.resolve(__dirname, '../../.env'), // From backend/src/seed/../../.env
  path.resolve(process.cwd(), '.env'),    // From backend/.env (current working directory)
];

let envLoaded = false;
for (const envPath of envPaths) {
  const result = dotenv.config({ path: envPath });
  if (!result.error) {
    console.log(`📄 Loaded .env from: ${envPath}`);
    envLoaded = true;
    break;
  }
}

// Fallback: try default location (current directory)
if (!envLoaded) {
  const result = dotenv.config();
  if (!result.error) {
    console.log(`📄 Loaded .env from default location`);
  } else {
    console.log(`⚠️  No .env file found. Using default or system environment variables.`);
  }
}

import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import Customer from '../hotel/models/Customer';
import Room from '../hotel/models/Room';
import Booking from '../hotel/models/Booking';
import {
  customerSeedData,
  roomSeedData,
  generateBookingSeedData,
} from './seedHotelData';

async function seedHotelData() {
  try {
    console.log('🌱 Starting Hotel Data Seeding...\n');
    
    // Show which MongoDB URI is being used (mask password for security)
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/minimart';
    const maskedUri = mongoUri.includes('@') 
      ? mongoUri.replace(/:([^:@]+)@/, ':****@') // Mask password
      : mongoUri;
    console.log(`📡 MongoDB URI: ${maskedUri}`);
    console.log(`   (Using ${process.env.MONGO_URI ? 'environment variable' : 'default'})\n`);

    // Connect to MongoDB
    await connectDB();
    console.log('✅ Connected to MongoDB\n');

    // ============================================
    // Step 1: Clear ONLY hotel collections
    // ============================================
    console.log('🗑️  Clearing hotel collections...');
    
    await Customer.deleteMany({});
    console.log('   ✓ Cleared Customers collection');

    await Room.deleteMany({});
    console.log('   ✓ Cleared Rooms collection');

    await Booking.deleteMany({});
    console.log('   ✓ Cleared Bookings collection');
    console.log('');

    // ============================================
    // Step 2: Seed Customers
    // ============================================
    console.log('👥 Seeding customers...');
    const createdCustomers = await Customer.insertMany(customerSeedData);
    console.log(`   ✓ Created ${createdCustomers.length} customers`);
    console.log('');

    // ============================================
    // Step 3: Seed Rooms
    // ============================================
    console.log('🛏️  Seeding rooms...');
    const createdRooms = await Room.insertMany(roomSeedData);
    console.log(`   ✓ Created ${createdRooms.length} rooms`);
    console.log('');

    // ============================================
    // Step 4: Seed Bookings
    // ============================================
    console.log('📅 Seeding bookings...');

    // Find customer 1 (Aadil Mir) and room 103 (deluxe, occupied)
    const customer1 = createdCustomers.find((c) => c.fullName === 'Aadil Mir');
    const room103 = createdRooms.find((r) => r.roomNumber === '103');

    if (!customer1 || !room103) {
      throw new Error('Required customer or room not found for booking');
    }

    // Create ONE active booking
    const bookingData = generateBookingSeedData(customer1._id, room103._id);
    const createdBooking = await Booking.create(bookingData);
    console.log(`   ✓ Created 1 active booking (Room ${room103.roomNumber})`);
    console.log('');

    // ============================================
    // Summary
    // ============================================
    console.log('✨ Hotel Data Seeding Complete!');
    console.log('');
    console.log('📊 Summary:');
    console.log(`   • Customers: ${createdCustomers.length}`);
    console.log(`   • Rooms: ${createdRooms.length}`);
    console.log(`   • Active Bookings: 1`);
    console.log('');
    console.log('✅ MiniMart data (Items, Categories, Sales) remains untouched.');
    console.log('');

    // Close connection
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Error seeding hotel data:', error);
    
    // Provide helpful error messages
    if (error.name === 'MongooseServerSelectionError' || error.message?.includes('ECONNREFUSED')) {
      console.error('\n💡 MongoDB Connection Failed!');
      console.error('   Please ensure MongoDB is running:');
      console.error('   1. If using local MongoDB: Start MongoDB service');
      console.error('   2. If using cloud MongoDB: Set MONGO_URI in .env file');
      console.error('   3. Example: MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/minimart\n');
    }
    
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
}

// Run the seed function
seedHotelData();

