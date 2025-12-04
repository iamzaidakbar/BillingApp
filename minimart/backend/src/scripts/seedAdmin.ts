import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import Admin from '../models/Admin';
import { connectDB } from '../config/db';

const DEFAULT_USERNAME = 'admin';
const DEFAULT_PASSWORD = 'admin123'; // Change this in production!

async function seedAdmin() {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ username: DEFAULT_USERNAME });
    if (existingAdmin) {
      console.log(`⚠️  Admin user "${DEFAULT_USERNAME}" already exists. Skipping creation.`);
      console.log('   To create a new admin, delete the existing one first or use a different username.');
      await mongoose.connection.close();
      process.exit(0);
    }

    // Create admin user
    const admin = new Admin({
      username: DEFAULT_USERNAME,
      password: DEFAULT_PASSWORD,
    });

    await admin.save();
    console.log(`✅ Admin user "${DEFAULT_USERNAME}" created successfully!`);
    console.log(`   Username: ${DEFAULT_USERNAME}`);
    console.log(`   Password: ${DEFAULT_PASSWORD}`);
    console.log('\n⚠️  IMPORTANT: Change the default password after first login!');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding admin:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  seedAdmin();
}

export { seedAdmin };

