# MiniMart Admin Application

A fullstack admin application for managing a mini-mart inventory and operations. Built with Node.js, Express, React, and MongoDB.

## 🏗️ Project Structure

```
/minimart
  /backend              # Node.js + Express + TypeScript API
    /src
      /config           # Database configuration
      /controllers      # Request handlers
      /middleware       # Auth middleware
      /models           # Mongoose models
      /reports          # Report service & routes
      /routes           # API routes
      /seed             # Database seeding
      /services         # Business logic
      /tests            # Jest test files
      /types            # TypeScript definitions
  /frontend             # React + Vite + Tailwind CSS
    /src
      /components       # Reusable UI components
      /hooks            # Custom React hooks
      /lib              # API client
      /pages            # Page components
      /pos              # POS system components
      /reports          # Reports UI components
      /types            # TypeScript definitions
  /.github/workflows    # CI/CD pipeline
  docker-compose.yml    # Development Docker setup
  docker-compose.prod.yml # Production Docker setup
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ (or 20+)
- npm or yarn
- Docker & Docker Compose (for containerized setup)
- MongoDB (for local development without Docker)

---

## 💻 Local Development

### Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs at: http://localhost:4000

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:5173

### Environment Variables

**Backend** (`/backend/.env`):
```env
NODE_ENV=development
PORT=4000
MONGO_URI=mongodb://localhost:27017/minimart
ADMIN_SECRET=your-secret-key-here
```

**Frontend** (`/frontend/.env`):
```env
VITE_API_URL=http://localhost:4000/api
VITE_ADMIN_SECRET=your-secret-key-here
```

---

## 🐳 Docker Compose

### Development Mode

Run all services (MongoDB, Backend, Frontend) with hot-reload:

```bash
docker compose up --build
```

### Production Mode

Build and run optimized production images:

```bash
# Set environment variables
export ADMIN_SECRET=your-secure-production-secret
export VITE_API_URL=http://your-domain.com/api

# Build and start
docker compose -f docker-compose.prod.yml up --build -d
```

### Services

| Service  | Dev URL               | Prod URL        | Description     |
| -------- | --------------------- | --------------- | --------------- |
| Frontend | http://localhost:5173 | http://localhost | React Admin App |
| Backend  | http://localhost:4000 | http://localhost:4000 | Express API     |
| MongoDB  | localhost:27017       | localhost:27017 | Database        |

### Stop Services

```bash
docker compose down          # Development
docker compose -f docker-compose.prod.yml down  # Production
```

### Stop and Remove Volumes

```bash
docker compose down -v
```

---

## 🌱 Database Seeding

Populate the database with sample categories and items:

```bash
cd backend
npm run seed
```

This creates:
- 5 sample categories (Beverages, Snacks, Dairy, Bakery, Household)
- 22 sample items with realistic data

---

## 🧪 Running Tests

The backend includes comprehensive Jest + Supertest tests with an in-memory MongoDB.

### Run All Tests

```bash
cd backend
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Run Tests with Coverage

```bash
npm run test:coverage
```

### Test Structure

```
/backend/src/tests
  setup.ts           # Test configuration & in-memory MongoDB
  category.test.ts   # Category CRUD tests
  item.test.ts       # Item CRUD tests
  sale.test.ts       # Sale creation & calculation tests
```

---

## 🔄 CI/CD Pipeline

The project includes a GitHub Actions workflow (`.github/workflows/ci.yml`) that runs on every push and pull request to the main branch.

### Pipeline Jobs

1. **Backend Job**
   - Install dependencies
   - Run linter
   - Run Jest tests (with MongoDB service)
   - Build TypeScript

2. **Frontend Job**
   - Install dependencies
   - Run linter
   - Build Vite

3. **Docker Job**
   - Build backend Docker image
   - Build frontend Docker image

### Run CI Locally

```bash
# Backend
cd backend
npm ci
npm run lint
npm test
npm run build

# Frontend
cd frontend
npm ci
npm run lint
npm run build
```

---

## 📊 Reports

### Using the Reports UI

Navigate to `/admin/reports` in the frontend to access:

1. **Daily Report** - Sales summary for a specific date
   - Total revenue, transactions, tax, discounts
   - Top selling items table

2. **Item Sales Report** - Sales breakdown by item
   - Filter by date range and specific item
   - Quantity sold, revenue, tax collected

### CSV Export

Both reports include an "Export CSV" button to download the data:

- Daily report exports top items with quantities and revenue
- Item sales report exports all items with full breakdown

### Reports API

```bash
# Daily Report
curl "http://localhost:4000/api/reports/daily?date=2025-12-03" \
  -H "x-admin-secret: your-secret"

# Item Sales Report
curl "http://localhost:4000/api/reports/item-sales?from=2025-12-01&to=2025-12-03" \
  -H "x-admin-secret: your-secret"

# Item Sales Report (filtered by item)
curl "http://localhost:4000/api/reports/item-sales?from=2025-12-01&to=2025-12-03&itemId=ITEM_ID" \
  -H "x-admin-secret: your-secret"
```

---

## 📁 API Endpoints

### Health Check (Public)

| Method | Endpoint      | Description  |
| ------ | ------------- | ------------ |
| GET    | `/api/health` | Health check |

### Categories (Protected)

| Method | Endpoint              | Description         |
| ------ | --------------------- | ------------------- |
| GET    | `/api/categories`     | List all categories |
| GET    | `/api/categories/:id` | Get single category |
| POST   | `/api/categories`     | Create category     |
| PUT    | `/api/categories/:id` | Update category     |
| DELETE | `/api/categories/:id` | Soft delete         |

### Items (Protected)

| Method | Endpoint          | Description                      |
| ------ | ----------------- | -------------------------------- |
| GET    | `/api/items`      | List items (filter: ?categoryId) |
| GET    | `/api/items/:id`  | Get single item                  |
| POST   | `/api/items`      | Create item                      |
| PUT    | `/api/items/:id`  | Update item                      |
| DELETE | `/api/items/:id`  | Soft delete                      |

### Sales (Protected)

| Method | Endpoint          | Description        |
| ------ | ----------------- | ------------------ |
| GET    | `/api/sales`      | List sales         |
| GET    | `/api/sales/:id`  | Get single sale    |
| POST   | `/api/sales`      | Create sale        |

### Reports (Protected)

| Method | Endpoint                  | Description            |
| ------ | ------------------------- | ---------------------- |
| GET    | `/api/reports/daily`      | Daily sales report     |
| GET    | `/api/reports/item-sales` | Item-wise sales report |

---

## 🔐 Authentication

All protected endpoints require the `x-admin-secret` header:

```bash
curl -X GET http://localhost:4000/api/categories \
  -H "x-admin-secret: your-secret-key"
```

---

## 🖥️ Frontend Routes

| Path               | Page               |
| ------------------ | ------------------ |
| `/`                | Redirects to admin |
| `/admin`           | Dashboard          |
| `/admin/categories`| Category Manager   |
| `/admin/items`     | Item Manager       |
| `/admin/pos`       | Point of Sale      |
| `/admin/reports`   | Reports Dashboard  |

---

## 🛠️ Tech Stack

**Backend:**
- Node.js 20
- Express.js
- TypeScript
- Mongoose (MongoDB ODM)
- Morgan (HTTP logging)
- Jest + Supertest (Testing)

**Frontend:**
- React 18
- Vite
- Tailwind CSS
- TypeScript
- React Router v6
- React Hook Form + Zod
- Axios
- Lucide Icons

**Infrastructure:**
- Docker + Docker Compose
- Nginx (production frontend)
- GitHub Actions (CI/CD)
- MongoDB 6

---

## 🚀 Production Deployment

### Build Production Images

```bash
# Build all services
docker compose -f docker-compose.prod.yml build

# Or build individually
docker build -t minimart-backend:latest ./backend
docker build -t minimart-frontend:latest ./frontend \
  --build-arg VITE_API_URL=https://api.yourdomain.com
```

### Deploy

```bash
# Start all services
docker compose -f docker-compose.prod.yml up -d

# View logs
docker compose -f docker-compose.prod.yml logs -f

# Scale if needed
docker compose -f docker-compose.prod.yml up -d --scale backend=3
```

### Health Checks

All services include health checks:
- Backend: `GET /api/health`
- Frontend: `GET /health`
- MongoDB: Internal ping command

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
