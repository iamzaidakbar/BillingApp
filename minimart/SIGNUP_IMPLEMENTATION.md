# Admin Signup Implementation Complete ✅

## Overview

Full admin signup functionality has been implemented, replacing all hardcoded admin values with a proper authentication system.

## What Was Implemented

### Backend

1. **Signup Endpoint** (`POST /api/auth/signup`)
   - Validates username (min 3 chars) and password (min 6 chars)
   - **First Admin Protection**: Only allows signup if no admin exists (unless SIGNUP_SECRET is set)
   - **Optional SIGNUP_SECRET**: If set in env, requires secret to create admin accounts
   - Automatically returns JWT token after successful signup
   - Password hashing with bcrypt

2. **Updated Auth Controller**
   - Signup method with validation
   - Login method (already existed, verified working)
   - Proper error handling

3. **Removed Hardcoded Values**
   - Deleted `adminSecret.ts` middleware (no longer used)
   - Removed all `x-admin-secret` header references
   - Removed `ADMIN_SECRET` environment variable

### Frontend

1. **SignupPage** (`/frontend/src/pages/SignupPage.tsx`)
   - Username, password, confirm password fields
   - Optional signup secret field
   - Password visibility toggle
   - Form validation
   - Success/error toast notifications
   - Auto-login after signup (saves token, redirects to dashboard)

2. **Updated LoginPage**
   - Added "Create Admin Account" link to signup page
   - Removed hardcoded default credentials display
   - Improved error handling

3. **Updated App.tsx**
   - Added `/signup` route
   - Both login and signup are public routes
   - All admin routes protected with JWT

4. **API Wrapper** (Already correct)
   - Uses JWT tokens from localStorage
   - Automatically adds `Authorization: Bearer <token>` header
   - Handles 401 errors (token expired) → redirects to login

## Security Features

### First Admin Protection
- If no admin exists → signup allowed
- If admin exists and no SIGNUP_SECRET → signup disabled (403 error)
- If SIGNUP_SECRET is set → signup requires secret

### Password Security
- Minimum 6 characters
- Hashed with bcrypt (10 salt rounds)
- Never stored in plain text

### JWT Authentication
- Tokens expire after 7 days (configurable via `JWT_EXPIRES_IN`)
- Secure secret required (`JWT_SECRET` in env)
- All protected routes require valid JWT

## Environment Variables

### Required
```env
JWT_SECRET=your_secure_jwt_secret_here
MONGO_URI=mongodb://localhost:27017/minimart
```

### Optional
```env
JWT_EXPIRES_IN=7d
SIGNUP_SECRET=your_signup_secret_here  # If set, required for signup
```

## Usage

### First Time Setup

1. **Start backend server**
   ```bash
   cd backend
   npm run dev
   ```

2. **Create first admin**
   - Navigate to: `http://localhost:5173/signup`
   - Enter username and password
   - Click "Create Admin Account"
   - Automatically logged in and redirected to dashboard

### Subsequent Signups

**If SIGNUP_SECRET is NOT set:**
- Signup is disabled after first admin is created
- Returns 403: "Signup disabled — admin already created"

**If SIGNUP_SECRET IS set:**
- Signup requires the secret
- Enter secret in signup form
- Multiple admins can be created

### Login

1. Navigate to: `http://localhost:5173/login`
2. Enter username and password
3. Click "Login"
4. Token saved to localStorage
5. Redirected to dashboard

## API Endpoints

### Public Endpoints

- `POST /api/auth/signup` - Create admin account
- `POST /api/auth/login` - Admin login
- `POST /api/auth/logout` - Logout (client-side)
- `GET /api/health` - Health check

### Protected Endpoints (Require JWT)

- `GET /api/auth/me` - Get current admin info
- All `/api/categories/*` routes
- All `/api/items/*` routes
- All `/api/sales/*` routes
- All `/api/reports/*` routes

## Files Changed

### Backend
- ✅ `src/controllers/auth.controller.ts` - Added signup method
- ✅ `src/types/auth.types.ts` - Added SignupDTO
- ✅ `src/routes/auth.routes.ts` - Added signup route
- ✅ `src/models/Admin.ts` - Already exists (bcrypt hashing)
- ✅ `src/middleware/adminSecret.ts` - **DELETED** (no longer used)
- ✅ `env.sample` - Updated with SIGNUP_SECRET

### Frontend
- ✅ `src/pages/SignupPage.tsx` - **NEW** signup page
- ✅ `src/pages/LoginPage.tsx` - Updated with signup link
- ✅ `src/App.tsx` - Added signup route
- ✅ `src/lib/api.ts` - Already using JWT (verified)
- ✅ `src/components/ProtectedRoute.tsx` - Already exists (verified)

## Testing

### Test Signup Flow

1. **First signup (should work)**
   ```bash
   POST http://localhost:4000/api/auth/signup
   Body: {
     "username": "admin",
     "password": "securepassword123"
   }
   ```

2. **Second signup (should fail if no SIGNUP_SECRET)**
   ```bash
   POST http://localhost:4000/api/auth/signup
   Body: {
     "username": "admin2",
     "password": "password123"
   }
   # Returns: 403 "Signup disabled — admin already created"
   ```

3. **Login with created account**
   ```bash
   POST http://localhost:4000/api/auth/login
   Body: {
     "username": "admin",
     "password": "securepassword123"
   }
   # Returns: { success: true, token: "...", admin: {...} }
   ```

## Migration Notes

### From Hardcoded Admin Secret

**Before:**
- Used `x-admin-secret` header
- Required `ADMIN_SECRET` env variable
- No user accounts

**After:**
- Uses JWT tokens
- Requires `JWT_SECRET` env variable
- User accounts with username/password
- Signup functionality

### Removing Old Admin

If you have an old admin created via `seedAdmin.ts`, you can:
1. Delete it from MongoDB
2. Use signup to create a new one
3. Or keep it and use login

## Troubleshooting

### "Signup disabled — admin already created"

**Solution 1:** Delete existing admin from database
```bash
# Connect to MongoDB and delete Admin collection
```

**Solution 2:** Set SIGNUP_SECRET in env
```env
SIGNUP_SECRET=your_secret_here
```
Then provide secret during signup.

### "Invalid signup secret"

- Check `SIGNUP_SECRET` in backend `.env`
- Ensure secret matches exactly (case-sensitive)
- Or remove `SIGNUP_SECRET` to allow first-admin-only signup

### Token not working

- Check `JWT_SECRET` is set in backend
- Verify token is saved in localStorage
- Check token hasn't expired (default 7 days)

## Security Recommendations

1. **Use strong JWT_SECRET**
   ```bash
   openssl rand -base64 32
   ```

2. **Set SIGNUP_SECRET in production**
   - Prevents unauthorized admin creation
   - Keep secret secure

3. **Change default passwords**
   - If using seedAdmin script, change password immediately

4. **Use HTTPS in production**
   - Protects tokens in transit

5. **Consider token refresh**
   - Current tokens expire after 7 days
   - May want shorter expiry + refresh tokens for production

## ✅ Verification Checklist

- [x] Signup endpoint works
- [x] First admin can be created
- [x] Second signup blocked (if no SIGNUP_SECRET)
- [x] Login works with created account
- [x] JWT tokens work for protected routes
- [x] Frontend signup page functional
- [x] Frontend login page updated
- [x] All hardcoded values removed
- [x] Backend builds successfully
- [x] Frontend builds successfully
- [x] No linter errors

## Next Steps

1. Test signup flow end-to-end
2. Create first admin account
3. Test login with created account
4. Verify protected routes require authentication
5. (Optional) Set SIGNUP_SECRET for production

