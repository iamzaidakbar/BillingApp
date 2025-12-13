/**
 * Simple script to test Cloudinary configuration
 * Run with: npx ts-node src/scripts/test-cloudinary.ts
 */
import cloudinary from '../config/cloudinary';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

async function testCloudinary() {
  console.log('\n🧪 Testing Cloudinary Configuration...\n');
  
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  console.log('Environment Variables:');
  console.log(`  CLOUDINARY_CLOUD_NAME: ${cloudName ? '✅ Set' : '❌ Missing'}`);
  console.log(`  CLOUDINARY_API_KEY: ${apiKey ? '✅ Set' : '❌ Missing'}`);
  console.log(`  CLOUDINARY_API_SECRET: ${apiSecret ? '✅ Set' : '❌ Missing'}\n`);

  if (!cloudName || !apiKey || !apiSecret) {
    console.error('❌ Cloudinary is not properly configured!');
    console.error('Please set all three environment variables in your .env file.\n');
    process.exit(1);
  }

  try {
    // Test API connection
    const result = await cloudinary.api.ping();
    console.log('✅ Cloudinary API Connection: SUCCESS');
    console.log(`   Status: ${result.status}\n`);
    
    console.log('✅ Cloudinary is properly configured and ready to use!\n');
  } catch (error: any) {
    console.error('❌ Cloudinary API Connection: FAILED');
    console.error(`   Error: ${error.message}\n`);
    console.error('Please verify your Cloudinary credentials are correct.\n');
    process.exit(1);
  }
}

testCloudinary();
