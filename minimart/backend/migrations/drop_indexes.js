/**
 * MongoDB Index Drop Script (Rollback)
 *
 * This script drops custom indexes created by create_indexes.js
 * Use this for rolling back index changes if needed.
 *
 * WARNING: This will drop indexes which may impact query performance.
 *
 * Usage:
 *   node migrations/drop_indexes.js
 *
 * Environment Variables:
 *   MONGODB_URI - MongoDB connection string (required)
 */

const { MongoClient } = require("mongodb");
require("dotenv").config();

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("❌ MONGODB_URI environment variable is required");
  process.exit(1);
}

// Indexes to drop (by name)
const INDEXES_TO_DROP = {
  items: [
    "idx_items_search",
    "idx_items_active_name",
    // Keep idx_items_categoryId and idx_items_sku as they're schema-defined
  ],
  sales: [
    "idx_sales_items_itemId",
    "idx_sales_date_payment",
    // Keep idx_sales_invoiceNumber and idx_sales_createdAt as they're schema-defined
  ],
  categories: ["idx_categories_order_name", "idx_categories_name"],
};

async function dropIndexes() {
  const client = new MongoClient(MONGODB_URI);

  try {
    await client.connect();
    console.log("✅ Connected to MongoDB");

    const db = client.db();

    for (const [collectionName, indexNames] of Object.entries(
      INDEXES_TO_DROP
    )) {
      console.log(`\n📦 Dropping indexes from ${collectionName}...`);
      const collection = db.collection(collectionName);

      for (const indexName of indexNames) {
        try {
          await collection.dropIndex(indexName);
          console.log(`  ✓ Dropped: ${indexName}`);
        } catch (error) {
          if (error.code === 27) {
            console.log(`  ⚠ Index not found: ${indexName} (already dropped)`);
          } else {
            console.error(`  ✗ Error dropping ${indexName}:`, error.message);
          }
        }
      }
    }

    console.log("\n✅ Index rollback complete!");
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  } finally {
    await client.close();
    console.log("\n👋 Disconnected from MongoDB");
  }
}

// Run if executed directly
if (require.main === module) {
  dropIndexes();
}

module.exports = { dropIndexes };
