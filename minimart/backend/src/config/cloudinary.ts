import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary
const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

if (cloudName && apiKey && apiSecret) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });
  console.log('✅ Cloudinary configured successfully');
  console.log(`   Cloud Name: ${cloudName}`);
  console.log(`   API Key: ${apiKey.substring(0, 4)}...`);
} else {
  console.error('❌ Cloudinary not configured!');
  console.error('   Missing environment variables:');
  if (!cloudName) console.error('   - CLOUDINARY_CLOUD_NAME');
  if (!apiKey) console.error('   - CLOUDINARY_API_KEY');
  if (!apiSecret) console.error('   - CLOUDINARY_API_SECRET');
  console.error('   Image uploads will fail without Cloudinary configuration.');
}

export default cloudinary;
