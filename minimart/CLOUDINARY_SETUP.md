# Cloudinary Setup Guide

This application uses Cloudinary for storing Aadhaar card images uploaded during silent check-in requests. **Images are uploaded directly from the frontend to Cloudinary**, then the URLs are sent to the backend.

## Setup Instructions

### 1. Create a Cloudinary Account

1. Go to [https://cloudinary.com](https://cloudinary.com)
2. Sign up for a free account
3. Once logged in, go to your Dashboard

### 2. Get Your Cloudinary Credentials

From your Cloudinary Dashboard, you'll find:

- **Cloud Name** (e.g., `dxyz123abc`)
- **API Key** (e.g., `123456789012345`)
- **API Secret** (e.g., `abcdefghijklmnopqrstuvwxyz123456`)

### 3. Create an Upload Preset

1. Go to **Settings** > **Upload** in your Cloudinary Dashboard
2. Scroll down to **Upload presets**
3. Click **Add upload preset**
4. Set the following:
   - **Preset name**: `aadhaar-upload` (or any name you prefer)
   - **Signing mode**: **Unsigned** (required for frontend uploads)
   - **Folder**: `aadhaar-cards` (optional, but recommended)
   - **Use filename**: Enable if you want to keep original filenames
5. Click **Save**

### 4. Configure Frontend Environment Variables

Add the following to your `.env` file in the `frontend` directory:

```env
VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=your_upload_preset_name
```

**Important**:

- Use `VITE_` prefix for Vite environment variables
- The upload preset name should match what you created in step 3

### 5. Configure Backend Environment Variables (Optional)

The backend Cloudinary config is optional now (only needed if you use Cloudinary elsewhere). If you want to keep it, add to `backend/.env`:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### 6. Restart Your Servers

After adding the environment variables, restart both servers:

```bash
# Frontend
cd frontend
npm run dev

# Backend
cd backend
npm run dev
```

## How It Works

1. **Frontend Upload**: When a customer selects Aadhaar images, they are uploaded directly to Cloudinary from the browser
2. **URL Retrieval**: The frontend receives secure Cloudinary URLs after upload
3. **Backend Storage**: The frontend sends the URLs (as strings) to the backend, which stores them in the database
4. **Image Display**: Images are displayed directly from Cloudinary CDN in the admin interface

**Benefits of Frontend Upload**:

- ✅ Faster uploads (direct to Cloudinary, no backend proxy)
- ✅ Reduced server load (backend doesn't handle file uploads)
- ✅ Better user experience (immediate feedback on upload progress)
- ✅ Automatic image optimization (max 1200x1200px, auto quality)
- ✅ CDN delivery for fast image loading
- ✅ Secure HTTPS URLs
- ✅ Scalable storage

## Benefits

- ✅ No local file storage needed
- ✅ Automatic image optimization
- ✅ CDN delivery for fast image loading
- ✅ Secure HTTPS URLs
- ✅ Scalable storage
- ✅ Works in production environments (Railway, Heroku, etc.)

## Troubleshooting

### Images not uploading?

1. Check that all three environment variables are set correctly
2. Verify your Cloudinary credentials in the Dashboard
3. Check backend logs for Cloudinary configuration messages
4. Ensure your Cloudinary account is active (free tier is sufficient)

### Images not displaying?

1. Check browser console for image loading errors
2. Verify the URLs stored in the database are valid Cloudinary URLs
3. Ensure CORS is properly configured in Cloudinary (Settings > Security)
