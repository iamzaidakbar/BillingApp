/**
 * Demo Data Seed Script
 * 
 * This script populates the database with realistic dummy data for all collections
 * to make the application look impressive during customer demos.
 * 
 * Collections populated:
 * - Admin (demo admin user)
 * - Categories (MiniMart product categories)
 * - Items (MiniMart products with stock)
 * - MiniMart Customers
 * - Sales (POS transactions)
 * - Purchases (Customer purchase records)
 * - Invoices (Hotel and MiniMart invoices)
 * - Rooms (Hotel rooms)
 * - Customers (Hotel customers)
 * - Bookings (Active and completed)
 * - HotelPayments (Payment records)
 * - HotelStayReports (Stay history)
 * - Notifications (Dashboard alerts)
 * 
 * Usage: npm run seed:demo
 */

import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
const envPaths = [
  path.resolve(__dirname, '../../.env'),
  path.resolve(process.cwd(), '.env'),
];

for (const envPath of envPaths) {
  const result = dotenv.config({ path: envPath });
  if (!result.error) {
    console.log(`📄 Loaded .env from: ${envPath}`);
    break;
  }
}

import mongoose, { Types } from 'mongoose';
import { connectDB } from '../config/db';

// Import all models
import Admin from '../models/Admin';
import Category from '../models/Category';
import Item from '../models/Item';
import Sale from '../models/Sale';
import MiniMartCustomer from '../models/MiniMartCustomer';
import Purchase from '../models/Purchase';
import Invoice from '../models/Invoice';
import Notification from '../models/Notification';
import AuditLog from '../models/AuditLog';

// Hotel models
import Room from '../hotel/models/Room';
import Customer from '../hotel/models/Customer';
import Booking from '../hotel/models/Booking';
import HotelPayment from '../hotel/models/HotelPayment';
import HotelStayReport from '../hotel/models/HotelStayReport';
import SilentCheckinRequest from '../hotel/models/SilentCheckinRequest';

// ============================================
// HELPER FUNCTIONS
// ============================================

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateInvoiceNumber(prefix: string): string {
  const date = new Date();
  const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const random = String(randomBetween(1000, 9999));
  return `${prefix}-${dateStr}-${random}`;
}

function getDateDaysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function getDateHoursAgo(hours: number): Date {
  const date = new Date();
  date.setHours(date.getHours() - hours);
  return date;
}

// ============================================
// SEED DATA DEFINITIONS
// ============================================

// MiniMart Categories
const categoriesData = [
  { name: 'Beverages', order: 1, isActive: true },
  { name: 'Snacks & Chips', order: 2, isActive: true },
  { name: 'Dairy Products', order: 3, isActive: true },
  { name: 'Bakery', order: 4, isActive: true },
  { name: 'Toiletries', order: 5, isActive: true },
  { name: 'Instant Food', order: 6, isActive: true },
  { name: 'Ice Cream', order: 7, isActive: true },
  { name: 'Personal Care', order: 8, isActive: true },
];

// MiniMart Items by category
const itemsDataByCategory: Record<string, Array<{ name: string; unitPrice: number; taxRate: number; sku: string; stockLevel: number }>> = {
  'Beverages': [
    { name: 'Coca Cola 500ml', unitPrice: 40, taxRate: 12, sku: 'BEV001', stockLevel: 150 },
    { name: 'Pepsi 500ml', unitPrice: 40, taxRate: 12, sku: 'BEV002', stockLevel: 120 },
    { name: 'Sprite 500ml', unitPrice: 40, taxRate: 12, sku: 'BEV003', stockLevel: 100 },
    { name: 'Thums Up 500ml', unitPrice: 40, taxRate: 12, sku: 'BEV004', stockLevel: 80 },
    { name: 'Limca 500ml', unitPrice: 40, taxRate: 12, sku: 'BEV005', stockLevel: 60 },
    { name: 'Fanta Orange 500ml', unitPrice: 40, taxRate: 12, sku: 'BEV006', stockLevel: 75 },
    { name: 'Red Bull 250ml', unitPrice: 125, taxRate: 28, sku: 'BEV007', stockLevel: 40 },
    { name: 'Monster Energy 350ml', unitPrice: 150, taxRate: 28, sku: 'BEV008', stockLevel: 35 },
    { name: 'Bisleri Water 1L', unitPrice: 20, taxRate: 0, sku: 'BEV009', stockLevel: 300 },
    { name: 'Kinley Water 1L', unitPrice: 20, taxRate: 0, sku: 'BEV010', stockLevel: 250 },
    { name: 'Real Juice Mango 1L', unitPrice: 110, taxRate: 12, sku: 'BEV011', stockLevel: 45 },
    { name: 'Tropicana Orange 1L', unitPrice: 120, taxRate: 12, sku: 'BEV012', stockLevel: 40 },
    { name: 'Appy Fizz 250ml', unitPrice: 30, taxRate: 12, sku: 'BEV013', stockLevel: 90 },
    { name: 'Frooti Mango 200ml', unitPrice: 15, taxRate: 12, sku: 'BEV014', stockLevel: 200 },
    { name: 'Maaza 250ml', unitPrice: 25, taxRate: 12, sku: 'BEV015', stockLevel: 150 },
  ],
  'Snacks & Chips': [
    { name: 'Lays Classic Salted', unitPrice: 20, taxRate: 12, sku: 'SNK001', stockLevel: 100 },
    { name: 'Lays Magic Masala', unitPrice: 20, taxRate: 12, sku: 'SNK002', stockLevel: 90 },
    { name: 'Kurkure Masala Munch', unitPrice: 20, taxRate: 12, sku: 'SNK003', stockLevel: 85 },
    { name: 'Doritos Nacho Cheese', unitPrice: 50, taxRate: 12, sku: 'SNK004', stockLevel: 50 },
    { name: 'Pringles Original', unitPrice: 199, taxRate: 12, sku: 'SNK005', stockLevel: 30 },
    { name: 'Pringles Sour Cream', unitPrice: 199, taxRate: 12, sku: 'SNK006', stockLevel: 25 },
    { name: 'Haldirams Bhujia 200g', unitPrice: 65, taxRate: 12, sku: 'SNK007', stockLevel: 60 },
    { name: 'Haldirams Mixture 200g', unitPrice: 70, taxRate: 12, sku: 'SNK008', stockLevel: 55 },
    { name: 'Bingo Mad Angles', unitPrice: 20, taxRate: 12, sku: 'SNK009', stockLevel: 80 },
    { name: 'Uncle Chips Plain', unitPrice: 20, taxRate: 12, sku: 'SNK010', stockLevel: 70 },
    { name: '5 Star Chocolate', unitPrice: 25, taxRate: 18, sku: 'SNK011', stockLevel: 120 },
    { name: 'Dairy Milk Silk', unitPrice: 80, taxRate: 18, sku: 'SNK012', stockLevel: 60 },
    { name: 'KitKat 4 Finger', unitPrice: 40, taxRate: 18, sku: 'SNK013', stockLevel: 80 },
    { name: 'Oreo Cookies 120g', unitPrice: 35, taxRate: 18, sku: 'SNK014', stockLevel: 90 },
    { name: 'Hide & Seek Biscuit', unitPrice: 30, taxRate: 18, sku: 'SNK015', stockLevel: 100 },
  ],
  'Dairy Products': [
    { name: 'Amul Milk 500ml', unitPrice: 30, taxRate: 0, sku: 'DRY001', stockLevel: 50 },
    { name: 'Amul Butter 100g', unitPrice: 55, taxRate: 5, sku: 'DRY002', stockLevel: 40 },
    { name: 'Amul Cheese Slice 5pk', unitPrice: 75, taxRate: 5, sku: 'DRY003', stockLevel: 35 },
    { name: 'Mother Dairy Curd 400g', unitPrice: 45, taxRate: 0, sku: 'DRY004', stockLevel: 30 },
    { name: 'Amul Lassi Sweet 200ml', unitPrice: 25, taxRate: 5, sku: 'DRY005', stockLevel: 60 },
    { name: 'Amul Kool Cafe 200ml', unitPrice: 30, taxRate: 12, sku: 'DRY006', stockLevel: 45 },
    { name: 'Epigamia Greek Yogurt', unitPrice: 60, taxRate: 5, sku: 'DRY007', stockLevel: 3 },
    { name: 'Amul Taza Milk 1L', unitPrice: 56, taxRate: 0, sku: 'DRY008', stockLevel: 40 },
  ],
  'Bakery': [
    { name: 'Britannia Bread 400g', unitPrice: 40, taxRate: 0, sku: 'BKR001', stockLevel: 25 },
    { name: 'Harvest Gold Bread', unitPrice: 45, taxRate: 0, sku: 'BKR002', stockLevel: 20 },
    { name: 'Croissant Plain', unitPrice: 35, taxRate: 5, sku: 'BKR003', stockLevel: 15 },
    { name: 'Chocolate Muffin', unitPrice: 45, taxRate: 12, sku: 'BKR004', stockLevel: 12 },
    { name: 'Britannia Cake Rusk', unitPrice: 50, taxRate: 12, sku: 'BKR005', stockLevel: 30 },
    { name: 'Parle-G Biscuit', unitPrice: 10, taxRate: 0, sku: 'BKR006', stockLevel: 200 },
    { name: 'Marie Gold Biscuit', unitPrice: 25, taxRate: 18, sku: 'BKR007', stockLevel: 100 },
    { name: 'Good Day Cookies', unitPrice: 30, taxRate: 18, sku: 'BKR008', stockLevel: 80 },
  ],
  'Toiletries': [
    { name: 'Colgate Toothpaste 100g', unitPrice: 65, taxRate: 18, sku: 'TLT001', stockLevel: 50 },
    { name: 'Oral-B Toothbrush', unitPrice: 40, taxRate: 18, sku: 'TLT002', stockLevel: 40 },
    { name: 'Dettol Soap 75g', unitPrice: 40, taxRate: 18, sku: 'TLT003', stockLevel: 60 },
    { name: 'Dove Shampoo 180ml', unitPrice: 180, taxRate: 18, sku: 'TLT004', stockLevel: 25 },
    { name: 'Head & Shoulders 180ml', unitPrice: 195, taxRate: 18, sku: 'TLT005', stockLevel: 20 },
    { name: 'Gillette Razor', unitPrice: 120, taxRate: 18, sku: 'TLT006', stockLevel: 30 },
    { name: 'Whisper Pads 8pk', unitPrice: 85, taxRate: 12, sku: 'TLT007', stockLevel: 35 },
    { name: 'Tissue Box 100pulls', unitPrice: 55, taxRate: 18, sku: 'TLT008', stockLevel: 45 },
  ],
  'Instant Food': [
    { name: 'Maggi Noodles 70g', unitPrice: 14, taxRate: 12, sku: 'INS001', stockLevel: 150 },
    { name: 'Maggi Noodles 4pk', unitPrice: 52, taxRate: 12, sku: 'INS002', stockLevel: 60 },
    { name: 'Top Ramen Curry', unitPrice: 15, taxRate: 12, sku: 'INS003', stockLevel: 80 },
    { name: 'Cup Noodles Masala', unitPrice: 50, taxRate: 12, sku: 'INS004', stockLevel: 40 },
    { name: 'MTR Ready Meal', unitPrice: 75, taxRate: 12, sku: 'INS005', stockLevel: 30 },
    { name: 'Knorr Soup Mix', unitPrice: 40, taxRate: 12, sku: 'INS006', stockLevel: 45 },
    { name: 'Aashirvaad Atta 1kg', unitPrice: 55, taxRate: 0, sku: 'INS007', stockLevel: 25 },
    { name: 'Fortune Rice 1kg', unitPrice: 70, taxRate: 5, sku: 'INS008', stockLevel: 20 },
  ],
  'Ice Cream': [
    { name: 'Cornetto Cone', unitPrice: 40, taxRate: 18, sku: 'ICE001', stockLevel: 50 },
    { name: 'Magnum Classic', unitPrice: 80, taxRate: 18, sku: 'ICE002', stockLevel: 30 },
    { name: 'Kwality Walls Feast', unitPrice: 25, taxRate: 18, sku: 'ICE003', stockLevel: 60 },
    { name: 'Amul Cup Vanilla', unitPrice: 30, taxRate: 18, sku: 'ICE004', stockLevel: 45 },
    { name: 'Amul Chocobar', unitPrice: 25, taxRate: 18, sku: 'ICE005', stockLevel: 55 },
    { name: 'Havmor Candy', unitPrice: 15, taxRate: 18, sku: 'ICE006', stockLevel: 70 },
  ],
  'Personal Care': [
    { name: 'Nivea Deo 150ml', unitPrice: 250, taxRate: 18, sku: 'PER001', stockLevel: 25 },
    { name: 'Axe Deo 150ml', unitPrice: 220, taxRate: 18, sku: 'PER002', stockLevel: 20 },
    { name: 'Vaseline Lotion 200ml', unitPrice: 180, taxRate: 18, sku: 'PER003', stockLevel: 30 },
    { name: 'Hand Sanitizer 100ml', unitPrice: 50, taxRate: 18, sku: 'PER004', stockLevel: 80 },
    { name: 'Wet Wipes 30pk', unitPrice: 75, taxRate: 18, sku: 'PER005', stockLevel: 50 },
    { name: 'Sunscreen SPF50', unitPrice: 350, taxRate: 18, sku: 'PER006', stockLevel: 15 },
    { name: 'Face Wash 100ml', unitPrice: 150, taxRate: 18, sku: 'PER007', stockLevel: 2 },
    { name: 'Lip Balm', unitPrice: 100, taxRate: 18, sku: 'PER008', stockLevel: 40 },
  ],
};

// Hotel Rooms
const roomsData = [
  { roomNumber: '101', type: 'single' as const, pricePerNight: 1200, status: 'available' as const },
  { roomNumber: '102', type: 'single' as const, pricePerNight: 1200, status: 'available' as const },
  { roomNumber: '103', type: 'double' as const, pricePerNight: 2000, status: 'occupied' as const },
  { roomNumber: '104', type: 'double' as const, pricePerNight: 2000, status: 'available' as const },
  { roomNumber: '105', type: 'double' as const, pricePerNight: 2000, status: 'cleaning' as const },
  { roomNumber: '201', type: 'deluxe' as const, pricePerNight: 3500, status: 'occupied' as const },
  { roomNumber: '202', type: 'deluxe' as const, pricePerNight: 3500, status: 'available' as const },
  { roomNumber: '203', type: 'deluxe' as const, pricePerNight: 3500, status: 'occupied' as const },
  { roomNumber: '204', type: 'family' as const, pricePerNight: 5000, status: 'available' as const },
  { roomNumber: '205', type: 'family' as const, pricePerNight: 5000, status: 'maintenance' as const },
  { roomNumber: '301', type: 'deluxe' as const, pricePerNight: 4000, status: 'available' as const },
  { roomNumber: '302', type: 'family' as const, pricePerNight: 6000, status: 'occupied' as const },
];

// Hotel Customers
const hotelCustomersData = [
  { fullName: 'Rajesh Kumar Sharma', phone: '9876543210', email: 'rajesh.sharma@gmail.com', adhaarNumber: '234567891234', address: '45, MG Road, Connaught Place, New Delhi - 110001' },
  { fullName: 'Priya Patel', phone: '9898765432', email: 'priya.patel@outlook.com', adhaarNumber: '345678912345', address: '12, Park Street, Kolkata - 700016' },
  { fullName: 'Amit Singh Chauhan', phone: '9765432109', email: 'amit.chauhan@yahoo.com', adhaarNumber: '456789123456', address: '78, Linking Road, Bandra West, Mumbai - 400050' },
  { fullName: 'Sneha Reddy', phone: '9654321098', email: 'sneha.reddy@gmail.com', adhaarNumber: '567891234567', address: '23, Necklace Road, Hyderabad - 500082' },
  { fullName: 'Vikram Malhotra', phone: '9543210987', email: 'vikram.m@company.com', adhaarNumber: '678912345678', address: '56, Brigade Road, Bangalore - 560025' },
  { fullName: 'Ananya Gupta', phone: '9432109876', email: 'ananya.gupta@hotmail.com', adhaarNumber: '789123456789', address: '89, Anna Salai, Chennai - 600002' },
  { fullName: 'Mohammed Farhan', phone: '9321098765', email: 'farhan.m@gmail.com', adhaarNumber: '891234567890', address: '34, Residency Road, Lucknow - 226001' },
  { fullName: 'Kavitha Nair', phone: '9210987654', email: 'kavitha.nair@icloud.com', adhaarNumber: '912345678901', address: '67, Marine Drive, Kochi - 682011' },
  { fullName: 'Arjun Verma', phone: '9109876543', email: 'arjun.verma@techcorp.in', adhaarNumber: '123456789012', address: '101, Civil Lines, Jaipur - 302006' },
  { fullName: 'Meera Krishnan', phone: '9012345678', email: 'meera.k@startup.io', adhaarNumber: '234567890123', address: '44, T Nagar, Chennai - 600017' },
];

// MiniMart Customers
const miniMartCustomersData = [
  { fullName: 'Suresh Iyer', phone: '9876541230', email: 'suresh.iyer@gmail.com', address: 'Block A, Sunrise Apartments, Pune' },
  { fullName: 'Deepika Menon', phone: '9765432101', email: 'deepika.m@yahoo.com', address: '15, Lake View Colony, Hyderabad' },
  { fullName: 'Rahul Verma', phone: '9654321012', email: 'rahul.v@outlook.com', address: '78, Green Park, Delhi' },
  { fullName: 'Nisha Sharma', phone: '9543210123', email: 'nisha.sharma@gmail.com', address: '23, Koramangala, Bangalore' },
  { fullName: 'Karthik Rajan', phone: '9432101234', email: 'karthik.r@tech.com', address: '56, Adyar, Chennai' },
];

// Customer names for sales
const walkInCustomers = [
  'Walk-in Customer',
  'Guest',
  'Mr. Sharma',
  'Mrs. Patel',
  'Mr. Kumar',
  'Ms. Singh',
  'Dr. Gupta',
  'Mr. Verma',
  'Mrs. Reddy',
  'Mr. Nair',
  'Ms. Krishnan',
  'Mr. Iyer',
  'Room 103 Guest',
  'Room 201 Guest',
  'Room 203 Guest',
  'Room 302 Guest',
];

// ============================================
// MAIN SEED FUNCTION
// ============================================

async function seedDemoData() {
  console.log('🎬 Starting Demo Data Seeding...\n');
  console.log('═══════════════════════════════════════════════════════════════');

  try {
    // Connect to MongoDB
    await connectDB();
    console.log('✅ Connected to MongoDB\n');

    // ============================================
    // Step 1: Create Admin User
    // ============================================
    console.log('👤 Creating admin user...');
    await Admin.deleteMany({});

    const admin = new Admin({
      username: 'admin',
      password: 'admin123',
      role: 'admin',
      nickname: 'Demo Admin',
      email: 'admin@minimart.demo',
    });
    await admin.save();
    console.log('   ✓ Created admin user (username: admin, password: admin123)\n');

    // ============================================
    // Step 2: Seed Categories
    // ============================================
    console.log('📁 Seeding categories...');
    await Category.deleteMany({});

    const createdCategories = await Category.insertMany(
      categoriesData.map(cat => ({ ...cat, createdBy: admin._id }))
    );
    const categoryMap = new Map(createdCategories.map(c => [c.name, c._id]));
    console.log(`   ✓ Created ${createdCategories.length} categories\n`);

    // ============================================
    // Step 3: Seed Items
    // ============================================
    console.log('📦 Seeding items...');
    await Item.deleteMany({});

    const itemsToInsert: any[] = [];
    for (const [categoryName, items] of Object.entries(itemsDataByCategory)) {
      const categoryId = categoryMap.get(categoryName);
      if (categoryId) {
        items.forEach(item => {
          itemsToInsert.push({
            ...item,
            categoryId,
            isActive: true,
            createdBy: admin._id,
          });
        });
      }
    }

    const createdItems = await Item.insertMany(itemsToInsert);
    console.log(`   ✓ Created ${createdItems.length} items\n`);

    // ============================================
    // Step 4: Seed Hotel Rooms
    // ============================================
    console.log('🛏️  Seeding hotel rooms...');
    await Room.deleteMany({});

    const createdRooms = await Room.insertMany(
      roomsData.map(room => ({ ...room, createdBy: admin._id }))
    );
    const roomMap = new Map(createdRooms.map(r => [r.roomNumber, r]));
    console.log(`   ✓ Created ${createdRooms.length} rooms\n`);

    // ============================================
    // Step 5: Seed Hotel Customers
    // ============================================
    console.log('👥 Seeding hotel customers...');
    await Customer.deleteMany({});

    const createdHotelCustomers = await Customer.insertMany(
      hotelCustomersData.map(cust => ({
        ...cust,
        customerData: { ratings: [], stays: randomBetween(1, 5), totalSpent: randomBetween(5000, 50000) },
        createdBy: admin._id,
      }))
    );
    console.log(`   ✓ Created ${createdHotelCustomers.length} hotel customers\n`);

    // ============================================
    // Step 6: Seed MiniMart Customers
    // ============================================
    console.log('🛒 Seeding minimart customers...');
    await MiniMartCustomer.deleteMany({});

    const createdMiniMartCustomers = await MiniMartCustomer.insertMany(
      miniMartCustomersData.map(cust => ({
        ...cust,
        totalOrders: randomBetween(3, 15),
        totalSpent: randomBetween(500, 5000),
        createdBy: admin._id,
      }))
    );
    console.log(`   ✓ Created ${createdMiniMartCustomers.length} minimart customers\n`);

    // ============================================
    // Step 7: Seed Active Bookings
    // ============================================
    console.log('📅 Seeding hotel bookings...');
    await Booking.deleteMany({});
    await HotelPayment.deleteMany({});
    await HotelStayReport.deleteMany({});

    const bookingsToCreate: any[] = [];
    const paymentsToCreate: any[] = [];
    const stayReportsToCreate: any[] = [];

    // Active bookings for occupied rooms
    const occupiedRooms = createdRooms.filter(r => r.status === 'occupied');
    let customerIndex = 0;

    for (const room of occupiedRooms) {
      const customer = createdHotelCustomers[customerIndex % createdHotelCustomers.length];
      customerIndex++;

      const checkInDaysAgo = randomBetween(1, 3);
      const intendedNights = randomBetween(2, 5);
      const checkInDate = getDateDaysAgo(checkInDaysAgo);
      checkInDate.setHours(14, 0, 0, 0);

      const expectedCheckOut = new Date(checkInDate);
      expectedCheckOut.setDate(expectedCheckOut.getDate() + intendedNights);
      expectedCheckOut.setHours(11, 0, 0, 0);

      const baseCharge = room.pricePerNight * checkInDaysAgo;
      const amountPaid = randomBetween(0, 1) === 1 ? baseCharge : randomBetween(0, baseCharge);

      const booking = {
        customerId: customer._id,
        roomId: room._id,
        roomIds: [room._id],
        checkInDate,
        expectedCheckOutAt: expectedCheckOut,
        intendedNights,
        nightsCharged: checkInDaysAgo,
        status: 'ACTIVE',
        reasonForVisit: randomElement(['Business', 'Tourism', 'Family Visit', 'Medical', 'Conference']),
        numberOfGuests: randomBetween(1, 3),
        idProofType: randomElement(['adhaar', 'voter', 'license']),
        idProofNumber: customer.adhaarNumber || '123456789012',
        paymentStatus: amountPaid >= baseCharge ? 'paid' : (amountPaid > 0 ? 'partial' : 'unpaid'),
        baseRoomCharge: baseCharge,
        extraCharges: 0,
        posCharges: 0,
        totalAmount: baseCharge,
        amountPaid,
        balanceDue: baseCharge - amountPaid,
        roomCharges: [],
        miniMartTotal: 0,
        createdBy: admin._id,
      };

      bookingsToCreate.push(booking);
    }

    // Historical completed bookings (for analytics)
    for (let i = 0; i < 20; i++) {
      const customer = createdHotelCustomers[i % createdHotelCustomers.length];
      const room = createdRooms[i % createdRooms.length];

      const checkOutDaysAgo = randomBetween(4, 30);
      const nightsStayed = randomBetween(1, 5);
      const checkInDaysAgo = checkOutDaysAgo + nightsStayed;

      const checkInDate = getDateDaysAgo(checkInDaysAgo);
      checkInDate.setHours(14, 0, 0, 0);

      const checkOutDate = getDateDaysAgo(checkOutDaysAgo);
      checkOutDate.setHours(11, 0, 0, 0);

      const expectedCheckOut = new Date(checkOutDate);
      expectedCheckOut.setHours(11, 0, 0, 0);

      const baseCharge = room.pricePerNight * nightsStayed;
      const miniMartTotal = randomBetween(0, 500);
      const totalAmount = baseCharge + miniMartTotal;

      const booking = {
        customerId: customer._id,
        roomId: room._id,
        roomIds: [room._id],
        checkInDate,
        checkOutDate,
        expectedCheckOutAt: expectedCheckOut,
        intendedNights: nightsStayed,
        nightsCharged: nightsStayed,
        actualNightsStayed: nightsStayed,
        status: 'CHECKED_OUT',
        reasonForVisit: randomElement(['Business', 'Tourism', 'Family Visit', 'Medical', 'Conference', 'Wedding']),
        numberOfGuests: randomBetween(1, 4),
        idProofType: randomElement(['adhaar', 'voter', 'license']),
        idProofNumber: customer.adhaarNumber || '123456789012',
        paymentStatus: 'paid',
        baseRoomCharge: baseCharge,
        extraCharges: 0,
        posCharges: 0,
        totalAmount,
        amountPaid: totalAmount,
        balanceDue: 0,
        roomCharges: [],
        miniMartTotal,
        stayRating: {
          stars: randomBetween(3, 5),
          notes: randomElement(['Great stay!', 'Comfortable room', 'Excellent service', 'Will visit again', '']),
          ratedAt: checkOutDate,
        },
        createdBy: admin._id,
        createdAt: checkInDate,
        updatedAt: checkOutDate,
      };

      bookingsToCreate.push(booking);

      // Create stay report for completed booking
      stayReportsToCreate.push({
        bookingId: null, // Will be set after booking creation
        roomNumber: room.roomNumber,
        roomType: room.type,
        customerName: customer.fullName,
        customerPhone: customer.phone,
        adhaarNumber: customer.adhaarNumber || '123456789012',
        checkInDate,
        checkOutDate,
        numberOfNights: nightsStayed,
        reasonForVisit: booking.reasonForVisit,
        numberOfGuests: booking.numberOfGuests,
        roomTotal: baseCharge,
        discount: 0,
        miniMartTotal,
        grandTotal: totalAmount,
        createdAt: checkOutDate,
      });
    }

    const createdBookings = await Booking.insertMany(bookingsToCreate);
    console.log(`   ✓ Created ${createdBookings.length} bookings (${occupiedRooms.length} active, ${bookingsToCreate.length - occupiedRooms.length} completed)\n`);

    // Create payments for completed bookings
    const completedBookings = createdBookings.filter(b => b.status === 'CHECKED_OUT');
    for (const booking of completedBookings) {
      paymentsToCreate.push({
        bookingId: booking._id,
        method: randomElement(['cash', 'upi', 'card']),
        amount: booking.totalAmount,
        createdAt: booking.checkOutDate,
      });
    }

    // Create payments for active bookings with payments
    const activeBookings = createdBookings.filter(b => b.status === 'ACTIVE' && b.amountPaid > 0);
    for (const booking of activeBookings) {
      paymentsToCreate.push({
        bookingId: booking._id,
        method: randomElement(['cash', 'upi', 'card']),
        amount: booking.amountPaid,
        createdAt: booking.checkInDate,
      });
    }

    await HotelPayment.insertMany(paymentsToCreate);
    console.log(`   ✓ Created ${paymentsToCreate.length} hotel payments\n`);

    // Create stay reports for completed bookings
    for (let i = 0; i < stayReportsToCreate.length; i++) {
      stayReportsToCreate[i].bookingId = completedBookings[i]._id;
    }
    await HotelStayReport.insertMany(stayReportsToCreate);
    console.log(`   ✓ Created ${stayReportsToCreate.length} stay reports\n`);

    // ============================================
    // Step 8: Seed Sales
    // ============================================
    console.log('💰 Seeding POS sales...');
    await Sale.deleteMany({});
    await Purchase.deleteMany({});
    await Invoice.deleteMany({});

    const salesToCreate: any[] = [];
    const purchasesToCreate: any[] = [];
    const invoicesToCreate: any[] = [];

    // Create sales for the past 30 days
    for (let daysAgo = 0; daysAgo < 30; daysAgo++) {
      const salesPerDay = daysAgo === 0 ? randomBetween(8, 15) : randomBetween(3, 12);

      for (let s = 0; s < salesPerDay; s++) {
        const saleDate = getDateDaysAgo(daysAgo);
        saleDate.setHours(randomBetween(8, 22), randomBetween(0, 59), 0, 0);

        const numItems = randomBetween(1, 5);
        const saleItems: any[] = [];
        let subtotal = 0;
        let taxTotal = 0;

        for (let i = 0; i < numItems; i++) {
          const item = randomElement(createdItems);
          const qty = randomBetween(1, 3);
          const lineTotal = item.unitPrice * qty;
          const itemTax = (lineTotal * item.taxRate) / 100;

          saleItems.push({
            itemId: item._id,
            name: item.name,
            qty,
            unitPrice: item.unitPrice,
            lineTotal,
          });

          subtotal += lineTotal;
          taxTotal += itemTax;
        }

        const total = subtotal + taxTotal;
        const invoiceNumber = generateInvoiceNumber('MM');
        const paymentMethod = randomElement(['CASH', 'CASH', 'CASH', 'UPI', 'UPI', 'CARD']);
        const customerName = randomElement(walkInCustomers);

        const sale = {
          invoiceNumber,
          items: saleItems,
          subtotal,
          taxTotal,
          discount: 0,
          total,
          paymentMethod,
          payments: [{ method: paymentMethod, amount: total }],
          changeGiven: 0,
          customerName,
          createdBy: admin._id,
          createdAt: saleDate,
          updatedAt: saleDate,
        };

        salesToCreate.push(sale);
      }
    }

    const createdSales = await Sale.insertMany(salesToCreate);
    console.log(`   ✓ Created ${createdSales.length} sales transactions\n`);

    // Create purchases for some sales (linked to minimart customers)
    for (let i = 0; i < Math.min(30, createdSales.length); i++) {
      const sale = createdSales[i];
      const customer = createdMiniMartCustomers[i % createdMiniMartCustomers.length];

      purchasesToCreate.push({
        saleId: sale._id,
        customerId: customer._id,
        customerName: customer.fullName,
        customerPhone: customer.phone,
        invoiceNumber: sale.invoiceNumber,
        totalAmount: sale.total,
        paymentStatus: 'paid',
        paymentMethod: sale.paymentMethod,
        createdBy: admin._id,
        createdAt: sale.createdAt,
      });

      // Create minimart invoice
      invoicesToCreate.push({
        invoiceNumber: sale.invoiceNumber,
        type: 'minimart',
        customerName: customer.fullName,
        customerPhone: customer.phone,
        totalAmount: sale.total,
        referenceId: sale._id,
        createdBy: admin._id,
        createdAt: sale.createdAt,
      });
    }

    await Purchase.insertMany(purchasesToCreate);
    console.log(`   ✓ Created ${purchasesToCreate.length} purchase records\n`);

    // Create hotel invoices for completed bookings
    for (const booking of completedBookings) {
      const customer = createdHotelCustomers.find(c => c._id.equals(booking.customerId));
      if (customer) {
        invoicesToCreate.push({
          invoiceNumber: generateInvoiceNumber('HTL'),
          type: 'hotel',
          customerName: customer.fullName,
          customerPhone: customer.phone,
          totalAmount: booking.totalAmount,
          referenceId: booking._id,
          createdBy: admin._id,
          createdAt: booking.checkOutDate,
        });
      }
    }

    await Invoice.insertMany(invoicesToCreate);
    console.log(`   ✓ Created ${invoicesToCreate.length} invoices\n`);

    // ============================================
    // Step 9: Seed Notifications
    // ============================================
    console.log('🔔 Seeding notifications...');
    await Notification.deleteMany({});

    const notificationsToCreate = [
      {
        type: 'low_stock',
        message: 'Epigamia Greek Yogurt is running low (3 units left)',
        severity: 'warning',
        data: { quantities: 3 },
        isRead: false,
        createdAt: getDateHoursAgo(2),
      },
      {
        type: 'low_stock',
        message: 'Face Wash 100ml is running low (2 units left)',
        severity: 'danger',
        data: { quantities: 2 },
        isRead: false,
        createdAt: getDateHoursAgo(4),
      },
      {
        type: 'booking_created',
        message: 'New check-in: Rajesh Kumar Sharma in Room 103',
        severity: 'info',
        data: {},
        isRead: false,
        createdAt: getDateHoursAgo(6),
      },
      {
        type: 'high_sale',
        message: 'High value sale completed: ₹1,250 (12 items)',
        severity: 'info',
        data: {},
        isRead: true,
        createdAt: getDateHoursAgo(8),
      },
      {
        type: 'checkout_overdue',
        message: 'Room 201 checkout is overdue by 2 hours',
        severity: 'warning',
        data: {},
        isRead: false,
        createdAt: getDateHoursAgo(1),
      },
      {
        type: 'booking_completed',
        message: 'Checkout completed: Priya Patel from Room 104 (4 nights, ₹8,500)',
        severity: 'info',
        data: {},
        isRead: true,
        createdAt: getDateDaysAgo(1),
      },
      {
        type: 'cleaning_required',
        message: 'Room 105 requires cleaning after checkout',
        severity: 'warning',
        data: {},
        isRead: false,
        createdAt: getDateHoursAgo(3),
      },
    ];

    await Notification.insertMany(notificationsToCreate);
    console.log(`   ✓ Created ${notificationsToCreate.length} notifications\n`);

    // ============================================
    // Step 10: Clear other collections
    // ============================================
    console.log('🧹 Cleaning up...');
    await AuditLog.deleteMany({});
    await SilentCheckinRequest.deleteMany({});
    console.log('   ✓ Cleared audit logs and silent check-in requests\n');

    // ============================================
    // Summary
    // ============================================
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('✨ DEMO DATA SEEDING COMPLETE!\n');
    console.log('📊 Summary:');
    console.log(`   • Admin User: 1 (username: admin, password: admin123)`);
    console.log(`   • Categories: ${createdCategories.length}`);
    console.log(`   • Items: ${createdItems.length}`);
    console.log(`   • Hotel Rooms: ${createdRooms.length}`);
    console.log(`   • Hotel Customers: ${createdHotelCustomers.length}`);
    console.log(`   • MiniMart Customers: ${createdMiniMartCustomers.length}`);
    console.log(`   • Bookings: ${createdBookings.length} (${occupiedRooms.length} active)`);
    console.log(`   • Hotel Payments: ${paymentsToCreate.length}`);
    console.log(`   • Stay Reports: ${stayReportsToCreate.length}`);
    console.log(`   • Sales: ${createdSales.length}`);
    console.log(`   • Purchases: ${purchasesToCreate.length}`);
    console.log(`   • Invoices: ${invoicesToCreate.length}`);
    console.log(`   • Notifications: ${notificationsToCreate.length}`);
    console.log('\n🔐 Login Credentials:');
    console.log('   Username: admin');
    console.log('   Password: admin123\n');
    console.log('═══════════════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ Error seeding demo data:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('👋 Database connection closed');
    process.exit(0);
  }
}

// Run the seed
seedDemoData();
