import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import Category from '../models/Category';
import Item from '../models/Item';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/minimart';

const categories = [
  { name: 'Beverages', order: 1 },
  { name: 'Snacks', order: 2 },
  { name: 'Dairy', order: 3 },
  { name: 'Bakery', order: 4 },
  { name: 'Household', order: 5 },
];

const itemsData = [
  // Beverages
  { name: 'Coca Cola 500ml', categoryIndex: 0, unitPrice: 25, taxRate: 5, sku: 'BEV001', stockLevel: 100 },
  { name: 'Pepsi 500ml', categoryIndex: 0, unitPrice: 23, taxRate: 5, sku: 'BEV002', stockLevel: 80 },
  { name: 'Sprite 500ml', categoryIndex: 0, unitPrice: 23, taxRate: 5, sku: 'BEV003', stockLevel: 60 },
  { name: 'Orange Juice 1L', categoryIndex: 0, unitPrice: 85, taxRate: 5, sku: 'BEV004', stockLevel: 40 },
  { name: 'Mineral Water 1L', categoryIndex: 0, unitPrice: 20, taxRate: 0, sku: 'BEV005', stockLevel: 200 },
  
  // Snacks
  { name: 'Lays Classic Chips', categoryIndex: 1, unitPrice: 30, taxRate: 12, sku: 'SNK001', stockLevel: 50 },
  { name: 'Doritos Nacho', categoryIndex: 1, unitPrice: 45, taxRate: 12, sku: 'SNK002', stockLevel: 40 },
  { name: 'Pringles Original', categoryIndex: 1, unitPrice: 120, taxRate: 12, sku: 'SNK003', stockLevel: 30 },
  { name: 'KitKat Bar', categoryIndex: 1, unitPrice: 25, taxRate: 12, sku: 'SNK004', stockLevel: 100 },
  { name: 'Oreo Cookies', categoryIndex: 1, unitPrice: 35, taxRate: 12, sku: 'SNK005', stockLevel: 60 },
  
  // Dairy
  { name: 'Fresh Milk 1L', categoryIndex: 2, unitPrice: 60, taxRate: 0, sku: 'DRY001', stockLevel: 30 },
  { name: 'Butter 200g', categoryIndex: 2, unitPrice: 55, taxRate: 5, sku: 'DRY002', stockLevel: 25 },
  { name: 'Cheese Slices 10pk', categoryIndex: 2, unitPrice: 90, taxRate: 5, sku: 'DRY003', stockLevel: 20 },
  { name: 'Yogurt 400g', categoryIndex: 2, unitPrice: 45, taxRate: 0, sku: 'DRY004', stockLevel: 35 },
  
  // Bakery
  { name: 'White Bread Loaf', categoryIndex: 3, unitPrice: 35, taxRate: 0, sku: 'BKR001', stockLevel: 20 },
  { name: 'Croissant', categoryIndex: 3, unitPrice: 40, taxRate: 5, sku: 'BKR002', stockLevel: 15 },
  { name: 'Muffin Chocolate', categoryIndex: 3, unitPrice: 35, taxRate: 5, sku: 'BKR003', stockLevel: 12 },
  { name: 'Sandwich Buns 6pk', categoryIndex: 3, unitPrice: 50, taxRate: 0, sku: 'BKR004', stockLevel: 25 },
  
  // Household
  { name: 'Tissue Box', categoryIndex: 4, unitPrice: 45, taxRate: 18, sku: 'HH001', stockLevel: 50 },
  { name: 'Dish Soap 500ml', categoryIndex: 4, unitPrice: 75, taxRate: 18, sku: 'HH002', stockLevel: 30 },
  { name: 'Hand Sanitizer 200ml', categoryIndex: 4, unitPrice: 65, taxRate: 18, sku: 'HH003', stockLevel: 40 },
  { name: 'Paper Towels 2pk', categoryIndex: 4, unitPrice: 85, taxRate: 18, sku: 'HH004', stockLevel: 35 },
];

async function seed(): Promise<void> {
  console.log('🌱 Starting seed process...\n');
  
  try {
    // Connect to MongoDB
    console.log(`📡 Connecting to MongoDB: ${MONGO_URI}`);
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await Category.deleteMany({});
    await Item.deleteMany({});
    console.log('✅ Existing data cleared\n');

    // Insert categories
    console.log('📁 Inserting categories...');
    const createdCategories = await Category.insertMany(categories);
    console.log(`✅ Created ${createdCategories.length} categories\n`);

    // Map category IDs
    const categoryIds = createdCategories.map((cat) => cat._id);

    // Insert items with category references
    console.log('📦 Inserting items...');
    const itemsToInsert = itemsData.map((item) => ({
      name: item.name,
      categoryId: categoryIds[item.categoryIndex],
      unitPrice: item.unitPrice,
      taxRate: item.taxRate,
      sku: item.sku,
      stockLevel: item.stockLevel,
    }));

    const createdItems = await Item.insertMany(itemsToInsert);
    console.log(`✅ Created ${createdItems.length} items\n`);

    // Print summary
    console.log('═══════════════════════════════════════');
    console.log('🎉 Seed data inserted successfully!');
    console.log('═══════════════════════════════════════');
    console.log('\n📊 Summary:');
    console.log(`   Categories: ${createdCategories.length}`);
    console.log(`   Items: ${createdItems.length}`);
    console.log('\n📋 Categories created:');
    createdCategories.forEach((cat) => {
      console.log(`   - ${cat.name} (order: ${cat.order})`);
    });

    // Display JWT_SECRET reminder
    console.log('\n🔐 Don\'t forget to set JWT_SECRET in your .env file!');
    console.log('   Example: JWT_SECRET=your-jwt-secret-here');
    console.log('\n👤 Create admin user with: npm run seed:admin\n');

  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB');
    process.exit(0);
  }
}

seed();

