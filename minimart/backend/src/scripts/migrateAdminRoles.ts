import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import Admin from '../models/Admin';
import { connectDB } from '../config/db';

/**
 * Migration script to add role and staff management fields to Admin model
 * - Sets all existing admins to role: 'admin'
 * - Sets all existing admins to isActive: true
 * - Sets createdBy, deletedAt, deletedBy to null for existing admins
 */
async function migrateAdminRoles() {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log('✅ Connected to MongoDB');

    // Find all admins that don't have role field or have null/undefined role
    const adminsToUpdate = await Admin.find({
      $or: [
        { role: { $exists: false } },
        { role: null },
        { role: undefined },
      ],
    });

    console.log(`📋 Found ${adminsToUpdate.length} admin(s) to update`);

    if (adminsToUpdate.length === 0) {
      console.log('✅ No admins need migration. All admins already have role field.');
      await mongoose.connection.close();
      process.exit(0);
    }

    // Update all admins to have role: 'admin' and isActive: true
    // Note: createdBy, deletedAt, deletedBy fields are optional and will be undefined/null
    // for existing admins, which is fine - they'll be set when staff is created/deleted
    const updateResult = await Admin.updateMany(
      {
        $or: [
          { role: { $exists: false } },
          { role: null },
          { role: undefined },
        ],
      },
      {
        $set: {
          role: 'admin',
          isActive: true,
        },
      }
    );

    console.log(`✅ Migration completed successfully!`);
    console.log(`   Updated ${updateResult.modifiedCount} admin(s)`);
    console.log(`   All admins now have role: 'admin'`);
    console.log(`   All admins now have isActive: true`);

    // Verify migration
    const allAdmins = await Admin.find({});
    const adminsWithoutRole = await Admin.find({
      $or: [
        { role: { $exists: false } },
        { role: null },
      ],
    });

    if (adminsWithoutRole.length > 0) {
      console.log(`⚠️  Warning: ${adminsWithoutRole.length} admin(s) still missing role field`);
    } else {
      console.log(`✅ Verification passed: All admins have role field`);
    }

    console.log(`\n📊 Total admins in database: ${allAdmins.length}`);
    const roleCounts = await Admin.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
        },
      },
    ]);
    console.log(`📊 Role distribution:`, roleCounts);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error migrating admin roles:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  migrateAdminRoles();
}

export { migrateAdminRoles };
