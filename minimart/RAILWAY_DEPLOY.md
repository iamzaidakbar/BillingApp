# 🚂 Deploying MiniMart to Railway

This guide walks you through deploying the MiniMart application to Railway.

## Prerequisites

- [Railway Account](https://railway.app/) (free tier available)
- Git repository with your MiniMart code
- MongoDB Atlas account (or use Railway's MongoDB plugin)

---

## Step 1: Create a New Project on Railway

1. Go to [Railway Dashboard](https://railway.app/dashboard)
2. Click **"New Project"**
3. Select **"Deploy from GitHub repo"**
4. Connect your GitHub account and select your MiniMart repository

---

## Step 2: Set Up MongoDB

### Option A: Railway MongoDB Plugin (Recommended for simplicity)
1. In your Railway project, click **"+ New"**
2. Select **"Database"** → **"MongoDB"**
3. Railway will create a MongoDB instance and provide a connection string

### Option B: MongoDB Atlas (Recommended for production)
1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Get your connection string
3. Make sure to whitelist `0.0.0.0/0` in Network Access (for Railway IPs)

---

## Step 3: Deploy Backend Service

1. In your Railway project, click **"+ New"** → **"GitHub Repo"**
2. Select your repo
3. Set **Root Directory**: `minimart/backend`
4. Railway will auto-detect Node.js and build

### Backend Environment Variables

Add these in Railway's **Variables** tab:

| Variable | Value | Description |
|----------|-------|-------------|
| `PORT` | `4000` | Server port (Railway may override) |
| `NODE_ENV` | `production` | Environment mode |
| `MONGO_URI` | `mongodb+srv://...` | MongoDB connection string |
| `ADMIN_SECRET` | `your-secure-secret` | API authentication secret |
| `ALLOWED_ORIGINS` | `https://your-frontend.railway.app` | CORS whitelist |

### Verify Backend
After deployment, visit: `https://your-backend.railway.app/api/health`

Expected response:
```json
{ "status": "ok" }
```

---

## Step 4: Deploy Frontend Service

1. In your Railway project, click **"+ New"** → **"GitHub Repo"**
2. Select the same repo
3. Set **Root Directory**: `minimart/frontend`
4. Railway will auto-detect and build

### Frontend Environment Variables

Add these in Railway's **Variables** tab:

| Variable | Value | Description |
|----------|-------|-------------|
| `VITE_API_URL` | `https://your-backend.railway.app/api` | Backend API URL |
| `VITE_ADMIN_SECRET` | `your-secure-secret` | Same as backend ADMIN_SECRET |

> ⚠️ **Important**: `VITE_` prefixed variables are embedded at build time. You may need to redeploy the frontend after changing these.

---

## Step 5: Configure Domains (Optional)

1. Go to each service's **Settings** tab
2. Under **Networking**, click **"Generate Domain"**
3. Or add your own custom domain

---

## Environment Variable Summary

### Backend (`minimart/backend`)
```bash
PORT=4000
NODE_ENV=production
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/minimart
ADMIN_SECRET=your-secure-random-secret-here
ALLOWED_ORIGINS=https://minimart-frontend.railway.app
```

### Frontend (`minimart/frontend`)
```bash
VITE_API_URL=https://minimart-backend.railway.app/api
VITE_ADMIN_SECRET=your-secure-random-secret-here
```

---

## Troubleshooting

### Backend Issues

**"Cannot connect to MongoDB"**
- Verify `MONGO_URI` is correct
- Check MongoDB Atlas Network Access (whitelist `0.0.0.0/0`)
- Ensure MongoDB user has readWrite permissions

**"CORS error"**
- Add frontend URL to `ALLOWED_ORIGINS` in backend variables
- Redeploy backend after changing

### Frontend Issues

**"API requests failing"**
- Verify `VITE_API_URL` points to backend Railway URL
- Check that `VITE_ADMIN_SECRET` matches backend's `ADMIN_SECRET`
- Redeploy frontend after changing VITE_ variables

**"Blank page after deploy"**
- Check build logs for TypeScript errors
- Verify all dependencies are in `dependencies` (not just `devDependencies`)

---

## Local Testing Before Deploy

```bash
# Backend
cd minimart/backend
npm install
npm run build
npm start

# Frontend (in another terminal)
cd minimart/frontend
npm install
npm run build
npm start
```

---

## Railway CLI (Optional)

Install Railway CLI for local development:

```bash
npm install -g @railway/cli
railway login
railway link
railway run npm start
```

---

## Cost Estimation

Railway's free tier includes:
- $5 of usage credits per month
- Enough for small projects and testing

For production, consider Railway's paid plans for:
- More resources
- Better uptime guarantees
- Custom domains without credit limits

---

## Support

- [Railway Documentation](https://docs.railway.app/)
- [Railway Discord](https://discord.gg/railway)
- [MiniMart Issues](https://github.com/your-repo/issues)

