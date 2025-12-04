/**
 * MongoDB Index Creation Script
 * 
 * This script creates performance-optimized indexes for the MiniMart database.
 * Run this script after deploying to a new environment or after schema changes.
 * 
 * Usage:
 *   node migrations/create_indexes.js
 * 
 * Or with mongosh:
 *   mongosh <connection_string> migrations/create_indexes.js
 * 
 * Environment Variables:
 *   MONGODB_URI - MongoDB connection string (required if running with node)
 */

const { MongoClient } = require('mongodb');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI environment variable is required');
  process.exit(1);
}

async function createIndexes() {
  const client = new MongoClient(MONGODB_URI);
  
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');
    
    const db = client.db();
    
    // ============================================
    // Items Collection Indexes
    // ============================================
    console.log('\n📦 Creating indexes for items collection...');
    
    const itemsCollection = db.collection('items');
    
    // Index for category filtering (already exists in schema but ensuring)
    await itemsCollection.createIndex(
      { categoryId: 1 },
      { name: 'idx_items_categoryId', background: true }
    );
    console.log('  ✓ Created index: idx_items_categoryId');
    
    // Text index for search functionality
    await itemsCollection.createIndex(
      { name: 'text', sku: 'text' },
      { 
        name: 'idx_items_search',
        weights: { name: 10, sku: 5 },
        background: true 
      }
    );
    console.log('  ✓ Created index: idx_items_search (text)');
    
    // Compound index for active items listing
    await itemsCollection.createIndex(
      { isActive: 1, name: 1 },
      { name: 'idx_items_active_name', background: true }
    );
    console.log('  ✓ Created index: idx_items_active_name');
    
    // Index for SKU lookups (if SKU is present)
    await itemsCollection.createIndex(
      { sku: 1 },
      { name: 'idx_items_sku', sparse: true, background: true }
    );
    console.log('  ✓ Created index: idx_items_sku');
    
    // ============================================
    // Sales Collection Indexes
    // ============================================
    console.log('\n💰 Creating indexes for sales collection...');
    
    const salesCollection = db.collection('sales');
    
    // Unique index for invoice number (already exists but ensuring)
    await salesCollection.createIndex(
      { invoiceNumber: 1 },
      { name: 'idx_sales_invoiceNumber', unique: true, background: true }
    );
    console.log('  ✓ Created index: idx_sales_invoiceNumber (unique)');
    
    // Index for date-based queries (most important for reports)
    await salesCollection.createIndex(
      { createdAt: -1 },
      { name: 'idx_sales_createdAt', background: true }
    );
    console.log('  ✓ Created index: idx_sales_createdAt');
    
    // Index for item-based report queries
    await salesCollection.createIndex(
      { 'items.itemId': 1 },
      { name: 'idx_sales_items_itemId', background: true }
    );
    console.log('  ✓ Created index: idx_sales_items_itemId');
    
    // Compound index for date range + payment method analytics
    await salesCollection.createIndex(
      { createdAt: -1, paymentMethod: 1 },
      { name: 'idx_sales_date_payment', background: true }
    );
    console.log('  ✓ Created index: idx_sales_date_payment');
    
    // ============================================
    // Categories Collection Indexes
    // ============================================
    console.log('\n📁 Creating indexes for categories collection...');
    
    const categoriesCollection = db.collection('categories');
    
    // Index for sorting by order
    await categoriesCollection.createIndex(
      { order: 1, name: 1 },
      { name: 'idx_categories_order_name', background: true }
    );
    console.log('  ✓ Created index: idx_categories_order_name');
    
    // Index for name lookups
    await categoriesCollection.createIndex(
      { name: 1 },
      { name: 'idx_categories_name', background: true }
    );
    console.log('  ✓ Created index: idx_categories_name');
    
    // ============================================
    // Verify Indexes
    // ============================================
    console.log('\n🔍 Verifying indexes...');
    
    const itemIndexes = await itemsCollection.indexes();
    console.log(`  Items: ${itemIndexes.length} indexes`);
    
    const saleIndexes = await salesCollection.indexes();
    console.log(`  Sales: ${saleIndexes.length} indexes`);
    
    const categoryIndexes = await categoriesCollection.indexes();
    console.log(`  Categories: ${categoryIndexes.length} indexes`);
    
    console.log('\n✅ All indexes created successfully!');
    
  } catch (error) {
    console.error('❌ Error creating indexes:', error);
    process.exit(1);
  } finally {
    await client.close();
    console.log('\n👋 Disconnected from MongoDB');
  }
}

// Run if executed directly
if (require.main === module) {
  createIndexes();
}

module.exports = { createIndexes };

