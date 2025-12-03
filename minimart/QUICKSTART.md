# MiniMart - Quick Start Guide

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ (recommended: 20)
- **npm** 9+
- **MongoDB** 6+ (or Docker)
- **Docker** & **Docker Compose** (optional, for containerized setup)

---

## 📦 Installation

### 1. Clone and Install

```bash
# Navigate to project
cd minimart

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment Variables

**Backend** - Create `backend/.env`:

```env
NODE_ENV=development
PORT=4000
MONGO_URI=mongodb://localhost:27017/minimart
ADMIN_SECRET=your-secret-key-here
```

**Frontend** - Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:4000/api
VITE_ADMIN_SECRET=your-secret-key-here
```

> ⚠️ **Important**: Both `ADMIN_SECRET` values must match!

---

## 🏃 Running the Application

### Option 1: Local Development (Recommended for Development)

**Terminal 1 - Start MongoDB** (if not using Docker):

```bash
mongod --dbpath /path/to/data
```

**Terminal 2 - Start Backend**:

```bash
cd backend
npm run dev
```

Backend runs at: http://localhost:4000

**Terminal 3 - Start Frontend**:

```bash
cd frontend
npm run dev
```

Frontend runs at: http://localhost:5173

### Option 2: Docker Compose (Development)

```bash
cd minimart
docker compose up --build
```

| Service  | URL                   |
| -------- | --------------------- |
| Frontend | http://localhost:5173 |
| Backend  | http://localhost:4000 |
| MongoDB  | localhost:27017       |

### Option 3: Docker Compose (Production)

```bash
# Set required environment variables
export ADMIN_SECRET=your-secure-production-secret
export VITE_API_URL=http://your-domain.com/api

# Build and start
docker compose -f docker-compose.prod.yml up --build -d
```

---

## 🌱 Seed Sample Data

Populate database with sample categories and items:

```bash
cd backend
npm run seed
```

This creates:

- 5 Categories (Beverages, Snacks, Dairy, Bakery, Household)
- 22 Items with prices, tax rates, and stock levels

---

## 🧪 Running Tests

```bash
cd backend

# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

---

## 📱 Using the Application

### Admin Dashboard

1. Open http://localhost:5173
2. Navigate using the sidebar:
   - **Dashboard** - Overview
   - **Categories** - Manage product categories
   - **Items** - Manage inventory items
   - **POS** - Point of Sale terminal
   - **Reports** - Sales reports

### Point of Sale (POS)

1. Go to **POS** from sidebar
2. Click items to add to basket
3. Use +/- to adjust quantities
4. Click "Proceed to Payment"
5. Select payment method and confirm
6. Print or start new sale

### Reports

1. Go to **Reports** from sidebar
2. **Daily Report**: Select date, view revenue/transactions
3. **Item Sales**: Select date range, filter by item
4. Click "Export CSV" to download data

---

## 🔌 API Endpoints

All protected endpoints require header: `x-admin-secret: your-secret`

### Health Check

```
GET /api/health
```

### Categories

```
GET    /api/categories
POST   /api/categories
PUT    /api/categories/:id
DELETE /api/categories/:id
```

### Items

```
GET    /api/items
GET    /api/items/:id
POST   /api/items
PUT    /api/items/:id
DELETE /api/items/:id
```

### Sales

```
GET  /api/sales
GET  /api/sales/:id
POST /api/sales
```

### Reports

```
GET /api/reports/daily?date=YYYY-MM-DD
GET /api/reports/item-sales?from=YYYY-MM-DD&to=YYYY-MM-DD&itemId=xxx
```

---

## 🛠️ Troubleshooting

### MongoDB Connection Failed

```
Error: MongoDB connection error
```

**Solution**: Ensure MongoDB is running on `localhost:27017` or update `MONGO_URI`

### 401 Unauthorized

```
{ "error": "Unauthorized", "message": "Missing x-admin-secret header" }
```

**Solution**: Set `VITE_ADMIN_SECRET` in frontend `.env` to match backend `ADMIN_SECRET`

### Port Already in Use

```
Error: listen EADDRINUSE :::4000
```

**Solution**: Kill the process using the port or change `PORT` in `.env`

### Docker Build Fails

```
npm ci: command not found
```

**Solution**: Ensure `package-lock.json` exists in both backend and frontend

---

## 📁 Project Structure

```
minimart/
├── backend/
│   ├── src/
│   │   ├── config/         # Database configuration
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Auth middleware
│   │   ├── models/         # Mongoose schemas
│   │   ├── reports/        # Reports service
│   │   ├── routes/         # API routes
│   │   ├── seed/           # Database seeding
│   │   ├── services/       # Business logic
│   │   ├── tests/          # Jest tests
│   │   └── types/          # TypeScript definitions
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/            # API client
│   │   ├── pages/          # Page components
│   │   ├── pos/            # POS system
│   │   ├── reports/        # Reports UI
│   │   └── types/          # TypeScript definitions
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── .github/workflows/      # CI/CD
├── docker-compose.yml      # Development
├── docker-compose.prod.yml # Production
└── README.md
```

---

## 🔐 Security Notes

1. **Never commit `.env` files** - They contain secrets
2. **Change default secrets** - Don't use example values in production
3. **Use HTTPS** - In production, always use SSL/TLS
4. **MongoDB Authentication** - Enable auth in production

---

## 📞 Support

For issues or questions, check:

1. This documentation
2. Code comments
3. GitHub Issues (if applicable)
