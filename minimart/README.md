# MiniMart Admin Application

A fullstack admin application for managing a mini-mart inventory and operations. Built with Node.js, Express, React, and MongoDB.

## 🏗️ Project Structure

```
/minimart
  /backend         # Node.js + Express + TypeScript API
  /frontend        # React + Vite + Tailwind CSS
  docker-compose.yml
  README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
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

---

## 🐳 Docker Compose (Full Stack)

Run all services (MongoDB, Backend, Frontend) with a single command:

```bash
docker compose up --build
```

### Services

| Service  | URL                   | Description     |
| -------- | --------------------- | --------------- |
| Frontend | http://localhost:5173 | React Admin App |
| Backend  | http://localhost:4000 | Express API     |
| MongoDB  | localhost:27017       | Database        |

### Stop Services

```bash
docker compose down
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

| Method | Endpoint                | Description            |
| ------ | ----------------------- | ---------------------- |
| GET    | `/api/reports/daily`    | Daily sales report     |
| GET    | `/api/reports/item-sales` | Item-wise sales report |

---

## 📊 Reports API

### Daily Sales Report

```
GET /api/reports/daily?date=YYYY-MM-DD
```

**Query Parameters:**
- `date` (optional): Report date in YYYY-MM-DD format. Defaults to today.

**Response:**
```json
{
  "success": true,
  "date": "2025-01-01",
  "summary": {
    "totalSalesCount": 12,
    "totalRevenue": 3480,
    "totalTax": 180,
    "totalDiscount": 50
  },
  "topItems": [
    { "itemId": "...", "name": "Coca Cola", "qtySold": 25, "revenue": 625 }
  ]
}
```

### Item-wise Sales Report

```
GET /api/reports/item-sales?from=YYYY-MM-DD&to=YYYY-MM-DD&itemId=xxx
```

**Query Parameters:**
- `from` (optional): Start date. Defaults to 7 days ago.
- `to` (optional): End date. Defaults to today.
- `itemId` (optional): Filter by specific item.

**Response:**
```json
{
  "success": true,
  "range": { "from": "2025-01-01", "to": "2025-01-07" },
  "items": [
    { "itemId": "...", "name": "Coca Cola", "qtySold": 50, "revenue": 1250, "taxCollected": 62.5 }
  ]
}
```

---

## 🔐 Authentication

All protected endpoints require the `x-admin-secret` header:

```bash
curl -X GET http://localhost:4000/api/categories \
  -H "x-admin-secret: your-secret-key"
```

Set `ADMIN_SECRET` in your `.env` file:

```env
ADMIN_SECRET=your-secret-key-here
```

---

## ⚙️ Environment Variables

Create a `.env` file in `/backend`:

```env
# Server
NODE_ENV=development
PORT=4000

# Database
MONGO_URI=mongodb://localhost:27017/minimart

# Security
ADMIN_SECRET=your-secret-key-here
```

---

## 🛠️ Tech Stack

**Backend:**

- Node.js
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

**Infrastructure:**

- Docker
- Docker Compose
- MongoDB 6

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
