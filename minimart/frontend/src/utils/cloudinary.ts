/**
 * Cloudinary upload utility for frontend
 * Uploads images directly to Cloudinary and returns the secure URL
 */

interface CloudinaryUploadResponse {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
}

/**
 * Upload an image file to Cloudinary
 * @param file - The image file to upload
 * @param folder - Optional folder name in Cloudinary (default: 'aadhaar-cards')
 * @returns Promise resolving to the secure URL of the uploaded image
 */
export async function uploadImageToCloudinary(
  file: File,
  folder: string = 'aadhaar-cards'
): Promise<string> {
  // Get Cloudinary config from environment variables
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  console.log('cloudName', cloudName);
  console.log('uploadPreset', uploadPreset);

  if (!cloudName) {
    throw new Error('Cloudinary cloud name is not configured. Please set VITE_CLOUDINARY_CLOUD_NAME in your .env file.');
  }

  if (!uploadPreset) {
    throw new Error('Cloudinary upload preset is not configured. Please set VITE_CLOUDINARY_UPLOAD_PRESET in your .env file.');
  }

  // Create FormData for Cloudinary upload
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', folder);
  
  // Note: Transformations should be configured in the upload preset itself
  // For unsigned uploads, transformations cannot be sent in the request
  // Configure them in Cloudinary Dashboard → Settings → Upload → Upload Presets

  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: 'Upload failed' } }));
      throw new Error(errorData.error?.message || `Upload failed with status ${response.status}`);
    }

    const data: CloudinaryUploadResponse = await response.json();
    
    if (!data.secure_url) {
      throw new Error('Upload succeeded but no URL was returned');
    }

    if (import.meta.env.DEV) {
      console.log('[CLOUDINARY] ✅ Image uploaded successfully:', data.secure_url);
    }
    return data.secure_url;
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('[CLOUDINARY] ❌ Upload error:', error);
    }
    throw error instanceof Error ? error : new Error('Failed to upload image to Cloudinary');
  }
}

/**
 * Upload multiple images to Cloudinary
 * @param files - Array of files to upload
 * @param folder - Optional folder name in Cloudinary
 * @returns Promise resolving to an array of secure URLs
 */
export async function uploadImagesToCloudinary(
  files: File[],
  folder: string = 'aadhaar-cards'
): Promise<string[]> {
  const uploadPromises = files.map((file) => uploadImageToCloudinary(file, folder));
  return Promise.all(uploadPromises);
}
