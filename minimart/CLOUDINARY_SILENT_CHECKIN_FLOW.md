# Cloudinary Silent Check-In Flow Documentation

## Overview

The silent check-in feature uses Cloudinary for storing Aadhaar card images. **Images are uploaded directly from the frontend browser to Cloudinary**, then the secure URLs are sent to the backend for storage.

## Complete Flow

### 1. Frontend Upload Process (`SilentCheckinFormPage.tsx`)

```
User selects Aadhaar images
    ↓
handleFileChange() validates file (type, size)
    ↓
User submits form
    ↓
handleSubmit() is called
    ↓
Step 1: Upload images to Cloudinary
    ├─ uploadImageToCloudinary(aadhaarFront) → frontUrl
    └─ uploadImageToCloudinary(aadhaarBack) → backUrl (optional)
    ↓
Step 2: Send URLs to backend
    └─ hotel.silentCheckin.createRequest({ aadhaarImages: { frontUrl, backUrl } })
```

### 2. Cloudinary Upload Utility (`cloudinary.ts`)

**Required Environment Variables:**

- `VITE_CLOUDINARY_CLOUD_NAME` - Your Cloudinary cloud name
- `VITE_CLOUDINARY_UPLOAD_PRESET` - Unsigned upload preset name

**Upload Process:**

1. Validates environment variables are set
2. Creates FormData with:
   - `file`: The image file
   - `upload_preset`: Your unsigned preset name
   - `folder`: 'aadhaar-cards' (default)
   - `transformation`: Auto-optimization (max 1200x1200px, auto quality)
3. POSTs to `https://api.cloudinary.com/v1_1/{cloudName}/image/upload`
4. Returns `secure_url` from Cloudinary response

**Key Features:**

- ✅ Direct browser-to-Cloudinary upload (no backend proxy)
- ✅ Automatic image optimization
- ✅ Secure HTTPS URLs
- ✅ Error handling with clear messages

### 3. Backend Storage (`silentCheckin.controller.ts`)

**Process:**

1. Receives request with `aadhaarImages` containing Cloudinary URLs
2. Validates URLs are from Cloudinary (logs warning if not)
3. Stores URLs in MongoDB as strings
4. No image processing needed - URLs are stored as-is

**Database Schema:**

```typescript
aadhaarImages: {
  frontUrl: string;  // Cloudinary secure URL
  backUrl?: string;  // Cloudinary secure URL (optional)
}
```

### 4. Admin View (`SilentCheckinApprovalModal.tsx`)

**Display Process:**

1. Retrieves request from backend (includes Cloudinary URLs)
2. Uses `getImageUrl()` helper to handle URLs:
   - If URL starts with `http://` or `https://` → use as-is (Cloudinary URL)
   - Otherwise → construct from base URL (backward compatibility)
3. Displays images directly from Cloudinary CDN
4. Supports zoom functionality for verification

## Environment Configuration

### Frontend `.env` File

```env
# Required for Cloudinary uploads
VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=your_upload_preset_name

# Note: API_KEY and API_SECRET are NOT needed for frontend uploads
# They are only for backend/server-side operations
```

### Backend `.env` File (Optional)

```env
# Only needed if using Cloudinary for other server-side operations
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

## Upload Preset Setup

1. Go to Cloudinary Dashboard → Settings → Upload
2. Scroll to **Upload presets**
3. Click **Add upload preset**
4. Configure:
   - **Preset name**: `aadhaar-upload` (or your preferred name)
   - **Signing mode**: **Unsigned** (required for frontend uploads)
   - **Folder**: `aadhaar-cards` (optional, for organization)
   - **Use filename**: Enable if you want original filenames
5. Save the preset

## Benefits

✅ **Performance**: Direct uploads bypass backend (faster)
✅ **Scalability**: No server storage needed
✅ **CDN Delivery**: Fast image loading worldwide
✅ **Auto Optimization**: Images automatically optimized
✅ **Security**: HTTPS URLs, no local file storage
✅ **Cost Effective**: Cloudinary free tier sufficient

## Error Handling

### Frontend Errors:

- Missing `VITE_CLOUDINARY_CLOUD_NAME` → Clear error message
- Missing `VITE_CLOUDINARY_UPLOAD_PRESET` → Clear error message
- Upload failure → Error shown to user with details
- Network errors → Caught and displayed

### Backend Validation:

- Checks URLs contain 'cloudinary.com'
- Logs warnings for non-Cloudinary URLs (but still accepts them)
- Validates frontUrl is present

## Testing

To test Cloudinary upload:

1. Ensure `.env` has correct values
2. Open browser console
3. Submit silent check-in form
4. Check console for:
   - `[CLOUDINARY] ✅ Image uploaded successfully: <url>`
   - Or `[CLOUDINARY] ❌ Upload error: <error>`

## Troubleshooting

### Upload Fails

- ✅ Check `VITE_CLOUDINARY_CLOUD_NAME` is set correctly
- ✅ Check `VITE_CLOUDINARY_UPLOAD_PRESET` exists and is unsigned
- ✅ Verify Cloudinary account is active
- ✅ Check browser console for specific error messages

### Images Not Displaying

- ✅ Verify URLs in database are valid Cloudinary URLs
- ✅ Check browser network tab for image requests
- ✅ Ensure CORS is enabled in Cloudinary settings
- ✅ Verify `getImageUrl()` helper is working correctly
