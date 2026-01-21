# 🏨 MiniMart + Hotel Management System

<div align="center">

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)
![React](https://img.shields.io/badge/React-18.2-61DAFB.svg)
![MongoDB](https://img.shields.io/badge/MongoDB-8.0-47A248.svg)

**A comprehensive fullstack application for managing hotel operations and minimart inventory with a modern, beautiful UI.**

[Features](#-features) • [Tech Stack](#-tech-stack) • [Quick Start](#-quick-start) • [Demo Data](#-demo-data) • [API Reference](#-api-reference)

</div>

---

## ✨ Features

### 🏨 Hotel Management

| Feature | Description |
|---------|-------------|
| 🛏️ **Room Management** | Create, update, and track rooms with different types (Single, Double, Deluxe, Family) |
| 📊 **Room Status Tracking** | Real-time status: Available, Occupied, Cleaning, Maintenance |
| 📝 **Check-In System** | Complete guest check-in with ID verification (Aadhaar, Voter ID, License) |
| 🚪 **Check-Out System** | Automated billing calculation with stay duration |
| 👥 **Customer Management** | Guest profiles with stay history, ratings, and spending records |
| 📅 **Booking Management** | Active bookings, history, cancellations with reasons |
| 💰 **Payment Processing** | Multiple payment methods (Cash, UPI, Card) with split payments |
| 📱 **Silent Check-In** | QR code based self check-in for guests |
| ⭐ **Stay Ratings** | Guest rating system with notes after checkout |
| 🧾 **Invoice Generation** | Professional PDF invoices for hotel stays |
| 📈 **Analytics Dashboard** | Occupancy trends, revenue breakdown, top guests, room performance |
| 📋 **Stay Reports** | Detailed historical stay reports with filters |

### 🛒 MiniMart / POS System

| Feature | Description |
|---------|-------------|
| 📦 **Inventory Management** | Categories and items with stock tracking |
| 💳 **Point of Sale (POS)** | Modern, touch-friendly POS interface |
| 🛍️ **Shopping Cart** | Add items, adjust quantities, apply discounts |
| 💵 **Multiple Payment Methods** | Cash, UPI, Card, Wallet support |
| 🔀 **Split Payments** | Pay using multiple methods in single transaction |
| 🧾 **Receipt Generation** | Print/download professional receipts |
| 📊 **Sales Reports** | Daily, weekly, monthly sales analytics |
| 📉 **Low Stock Alerts** | Automatic notifications for low inventory |
| 👤 **Customer Tracking** | Purchase history per customer |
| 🏷️ **Tax Calculation** | Automatic GST/tax computation per item |

### 👤 User Management & Security

| Feature | Description |
|---------|-------------|
| 🔐 **JWT Authentication** | Secure token-based authentication |
| 👨‍💼 **Role-Based Access** | Admin and Staff roles with different permissions |
| 👥 **Staff Management** | Create, update, deactivate staff accounts |
| 📝 **Audit Trail** | Complete activity logging for accountability |
| 🔑 **Password Reset** | Email-based password recovery |
| 👤 **User Profiles** | Customizable profiles with avatars |
| ⚙️ **User Preferences** | Navbar behavior, favorites, settings |

### 📊 Reports & Analytics

| Feature | Description |
|---------|-------------|
| 📈 **Dashboard** | Real-time overview of all operations |
| 💰 **Revenue Reports** | Daily, item-wise, category-wise breakdowns |
| 🏨 **Hotel Analytics** | 30-day occupancy trends, revenue charts |
| 📊 **Room Performance** | Best performing rooms by revenue |
| 👥 **Top Guests** | Highest spending customers |
| 📤 **CSV Export** | Export any report to CSV |
| 🥧 **Visual Charts** | Line charts, bar charts, pie charts |

### 🔔 Notifications & Alerts

| Feature | Description |
|---------|-------------|
| 📦 **Low Stock Alerts** | When inventory drops below threshold |
| ⏰ **Checkout Overdue** | Guests past their checkout time |
| 🧹 **Cleaning Required** | Rooms needing housekeeping |
| 💰 **High Value Sales** | Notable large transactions |
| 📅 **New Bookings** | Real-time booking notifications |

### 🎨 UI/UX Features

| Feature | Description |
|---------|-------------|
| 🌙 **Dark Theme** | Beautiful dark mode interface |
| 📱 **Responsive Design** | Works on desktop, tablet, and mobile |
| ⌨️ **Command Palette** | Quick navigation with keyboard shortcuts |
| ⭐ **Favorites** | Pin frequently used pages |
| 🔄 **Real-time Updates** | Auto-refresh data across the app |
| 📋 **Data Tables** | Sortable, filterable, paginated tables |
| 🎯 **Toast Notifications** | Non-intrusive success/error messages |
| 📅 **Date Pickers** | Easy date and time selection |
| 📄 **PDF Generation** | Download invoices and receipts |
| 📱 **WhatsApp Integration** | Share invoices via WhatsApp |

---

## 🛠️ Tech Stack

### Backend

| Technology | Purpose |
|------------|---------|
| ![Node.js](https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white) | Runtime Environment |
| ![Express](https://img.shields.io/badge/Express-4.18-000000?logo=express&logoColor=white) | Web Framework |
| ![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?logo=typescript&logoColor=white) | Type Safety |
| ![MongoDB](https://img.shields.io/badge/MongoDB-8.0-47A248?logo=mongodb&logoColor=white) | Database |
| ![Mongoose](https://img.shields.io/badge/Mongoose-8.0-880000?logo=mongoose&logoColor=white) | ODM |
| ![JWT](https://img.shields.io/badge/JWT-Auth-000000?logo=jsonwebtokens&logoColor=white) | Authentication |
| ![Bcrypt](https://img.shields.io/badge/Bcrypt-6.0-003A70) | Password Hashing |
| ![PDFKit](https://img.shields.io/badge/PDFKit-0.17-red) | PDF Generation |
| ![Nodemailer](https://img.shields.io/badge/Nodemailer-7.0-22B573) | Email Service |
| ![Cloudinary](https://img.shields.io/badge/Cloudinary-1.41-3448C5) | Image Storage |
| ![Node-Cron](https://img.shields.io/badge/Node--Cron-4.2-green) | Scheduled Tasks |
| ![Jest](https://img.shields.io/badge/Jest-29-C21325?logo=jest&logoColor=white) | Testing |

### Frontend

| Technology | Purpose |
|------------|---------|
| ![React](https://img.shields.io/badge/React-18.2-61DAFB?logo=react&logoColor=white) | UI Library |
| ![Vite](https://img.shields.io/badge/Vite-5.0-646CFF?logo=vite&logoColor=white) | Build Tool |
| ![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?logo=typescript&logoColor=white) | Type Safety |
| ![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06B6D4?logo=tailwindcss&logoColor=white) | Styling |
| ![React Router](https://img.shields.io/badge/React_Router-6.21-CA4245?logo=reactrouter&logoColor=white) | Routing |
| ![React Hook Form](https://img.shields.io/badge/React_Hook_Form-7.49-EC5990?logo=reacthookform&logoColor=white) | Forms |
| ![Zod](https://img.shields.io/badge/Zod-3.22-3E67B1) | Validation |
| ![Recharts](https://img.shields.io/badge/Recharts-3.5-22B5BF) | Charts |
| ![Axios](https://img.shields.io/badge/Axios-1.6-5A29E4) | HTTP Client |
| ![Lucide](https://img.shields.io/badge/Lucide-0.294-F56565) | Icons |
| ![jsPDF](https://img.shields.io/badge/jsPDF-3.0-red) | PDF Generation |
| ![React QR Code](https://img.shields.io/badge/QR_Code-2.0-000000) | QR Generation |

### Infrastructure

| Technology | Purpose |
|------------|---------|
| ![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white) | Containerization |
| ![Nginx](https://img.shields.io/badge/Nginx-Production-009639?logo=nginx&logoColor=white) | Reverse Proxy |
| ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI/CD-2088FF?logo=githubactions&logoColor=white) | Automation |

---

## 🏗️ Project Structure

```
📦 minimart/
├── 📂 backend/                    # Node.js + Express API
│   ├── 📂 src/
│   │   ├── 📂 config/            # Database & Cloudinary config
│   │   ├── 📂 controllers/       # Request handlers
│   │   ├── 📂 hotel/             # Hotel module
│   │   │   ├── 📂 controllers/   # Hotel controllers
│   │   │   ├── 📂 models/        # Hotel models
│   │   │   ├── 📂 routes/        # Hotel routes
│   │   │   ├── 📂 services/      # Hotel business logic
│   │   │   └── 📂 utils/         # Hotel utilities
│   │   ├── 📂 middleware/        # Auth, rate limiting, caching
│   │   ├── 📂 models/            # Mongoose models
│   │   ├── 📂 reports/           # Report service & routes
│   │   ├── 📂 routes/            # API routes
│   │   ├── 📂 scripts/           # Migration scripts
│   │   ├── 📂 seed/              # Database seeding
│   │   ├── 📂 services/          # Business logic
│   │   ├── 📂 tests/             # Jest tests
│   │   ├── 📂 types/             # TypeScript types
│   │   └── 📂 utils/             # Utilities
│   ├── 📄 Dockerfile
│   └── 📄 package.json
├── 📂 frontend/                   # React + Vite App
│   ├── 📂 src/
│   │   ├── 📂 components/        # Reusable components
│   │   │   ├── 📂 Category/      # Category components
│   │   │   ├── 📂 hotel/         # Hotel components
│   │   │   ├── 📂 Item/          # Item components
│   │   │   ├── 📂 Layout/        # Navbar, Sidebar
│   │   │   ├── 📂 minimart/      # MiniMart components
│   │   │   └── 📂 ui/            # UI components
│   │   ├── 📂 context/           # React context
│   │   ├── 📂 hooks/             # Custom hooks
│   │   ├── 📂 lib/               # API client, utilities
│   │   ├── 📂 pages/             # Page components
│   │   │   ├── 📂 hotel/         # Hotel pages
│   │   │   ├── 📂 minimart/      # MiniMart pages
│   │   │   └── 📂 silent-checkin/# Silent check-in
│   │   ├── 📂 pos/               # POS system
│   │   ├── 📂 reports/           # Reports UI
│   │   ├── 📂 types/             # TypeScript types
│   │   └── 📂 utils/             # Utilities
│   ├── 📄 Dockerfile
│   └── 📄 package.json
├── 📂 .github/workflows/          # CI/CD pipeline
├── 📄 docker-compose.yml          # Development setup
├── 📄 docker-compose.prod.yml     # Production setup
└── 📄 README.md
```

---

## 🚀 Quick Start

### Prerequisites

- 📦 Node.js 18+ (or 20+)
- 📦 npm or yarn
- 🐳 Docker & Docker Compose (optional)
- 🍃 MongoDB (for local development)

### Option 1: Local Development

#### 1️⃣ Clone the repository

```bash
git clone https://github.com/yourusername/minimart.git
cd minimart
```

#### 2️⃣ Setup Backend

```bash
cd backend
npm install

# Create .env file
cp env.sample .env
# Edit .env with your configuration

# Start development server
npm run dev
```

#### 3️⃣ Setup Frontend

```bash
cd frontend
npm install

# Create .env file
cp env.sample .env
# Edit .env with your configuration

# Start development server
npm run dev
```

#### 4️⃣ Access the Application

| Service | URL |
|---------|-----|
| 🖥️ Frontend | http://localhost:5173 |
| 🔌 Backend API | http://localhost:4000 |
| 📊 API Health | http://localhost:4000/api/health |

### Option 2: Docker Compose

#### Development Mode (with hot-reload)

```bash
docker compose up --build
```

#### Production Mode

```bash
# Set environment variables
export ADMIN_SECRET=your-secure-secret
export VITE_API_URL=http://your-domain.com/api

# Build and start
docker compose -f docker-compose.prod.yml up --build -d
```

---

## 🌱 Demo Data

Populate the database with realistic demo data for customer presentations:

```bash
cd backend
npm run seed:demo
```

### 📊 What Gets Created

| Collection | Count | Description |
|------------|-------|-------------|
| 👤 Admin | 1 | Demo admin user |
| 📁 Categories | 8 | Product categories |
| 📦 Items | 77 | Products with prices & stock |
| 🛏️ Rooms | 12 | Hotel rooms (all types) |
| 👥 Hotel Customers | 10 | Guest profiles |
| 🛒 MiniMart Customers | 5 | Regular customers |
| 📅 Bookings | 24+ | Active & completed |
| 💰 Payments | 20+ | Payment records |
| 📋 Stay Reports | 20 | Historical stays |
| 🧾 Sales | 200+ | 30 days of transactions |
| 📄 Invoices | 50+ | Hotel & minimart |
| 🔔 Notifications | 7 | Dashboard alerts |

### 🔐 Demo Login Credentials

```
Username: admin
Password: admin123
```

### Other Seed Commands

```bash
# Seed only categories and items
npm run seed

# Seed admin user only
npm run seed:admin

# Seed hotel data only
npm run seed:hotel
```

---

## 🔧 Environment Variables

### Backend (`/backend/.env`)

```env
# Server
NODE_ENV=development
PORT=4000

# Database
MONGO_URI=mongodb://localhost:27017/minimart

# Authentication
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# Cloudinary (for image uploads)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Email (for password reset)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL=noreply@minimart.com
```

### Frontend (`/frontend/.env`)

```env
VITE_API_URL=http://localhost:4000/api
VITE_CLOUDINARY_CLOUD_NAME=your-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-upload-preset
```

---

## 📡 API Reference

### 🔐 Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Admin/Staff login |
| POST | `/api/auth/signup` | Create account |
| POST | `/api/auth/forgot-password` | Request password reset |
| POST | `/api/auth/reset-password` | Reset password |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |

### 📁 Categories

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/categories` | List all categories |
| GET | `/api/categories/:id` | Get single category |
| POST | `/api/categories` | Create category |
| PUT | `/api/categories/:id` | Update category |
| DELETE | `/api/categories/:id` | Soft delete category |

### 📦 Items

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/items` | List items (filter: ?categoryId) |
| GET | `/api/items/:id` | Get single item |
| POST | `/api/items` | Create item |
| PUT | `/api/items/:id` | Update item |
| DELETE | `/api/items/:id` | Soft delete item |

### 💰 Sales

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sales` | List sales (paginated) |
| GET | `/api/sales/:id` | Get single sale |
| POST | `/api/sales` | Create sale |

### 🏨 Hotel - Rooms

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/hotel/rooms/list` | List all rooms |
| GET | `/api/hotel/rooms/with-occupants` | List rooms with current guests |
| POST | `/api/hotel/rooms/create` | Create room |
| PUT | `/api/hotel/rooms/:id` | Update room |
| PATCH | `/api/hotel/rooms/:id/status` | Update room status |

### 🏨 Hotel - Customers

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/hotel/customers/list` | List customers (paginated) |
| GET | `/api/hotel/customers/:id` | Get customer detail |
| POST | `/api/hotel/customers/create` | Create customer |
| PUT | `/api/hotel/customers/:id` | Update customer |
| DELETE | `/api/hotel/customers/:id` | Delete customer |

### 🏨 Hotel - Bookings

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/hotel/bookings` | List bookings (paginated) |
| GET | `/api/hotel/bookings/active` | List active bookings |
| GET | `/api/hotel/bookings/history` | List completed bookings |
| GET | `/api/hotel/bookings/:id` | Get booking detail |
| POST | `/api/hotel/bookings/checkin` | Check-in guest |
| POST | `/api/hotel/bookings/checkout` | Check-out guest |
| POST | `/api/hotel/bookings/:id/cancel` | Cancel booking |
| POST | `/api/hotel/bookings/:id/add-payment` | Add payment |
| POST | `/api/hotel/bookings/:id/rate-stay` | Rate stay |
| GET | `/api/hotel/bookings/:id/invoice` | Get invoice data |

### 📊 Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports/daily` | Daily sales report |
| GET | `/api/reports/item-sales` | Item-wise sales report |
| GET | `/api/hotel/reports/summary` | Hotel summary |
| GET | `/api/hotel/reports/analytics/v2` | Hotel analytics |
| GET | `/api/hotel/reports/stays` | Stay reports |

### 🔔 Notifications

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notifications` | List notifications |
| GET | `/api/notifications/filtered` | Filter notifications |
| PATCH | `/api/notifications/:id/read` | Mark as read |
| PATCH | `/api/notifications/read-all` | Mark all as read |
| DELETE | `/api/notifications/:id` | Delete notification |

---

## 🖥️ Frontend Routes

### 👨‍💼 Admin Routes (`/admin/*`)

| Path | Page | Description |
|------|------|-------------|
| `/admin` | Dashboard | Overview & stats |
| `/admin/categories` | Categories | Manage categories |
| `/admin/items` | Items | Manage inventory |
| `/admin/pos` | POS | Point of sale |
| `/admin/bills` | Bills | Sales history |
| `/admin/reports` | Reports | Sales reports |
| `/admin/invoices` | Invoices | All invoices |
| `/admin/minimart/purchases` | Purchases | Customer purchases |
| `/admin/notifications` | Notifications | Alert center |
| `/admin/hotel/customers` | Hotel Customers | Guest management |
| `/admin/hotel/rooms` | Rooms | Room management |
| `/admin/hotel/checkin` | Check-In | Guest check-in |
| `/admin/hotel/checkout` | Check-Out | Guest checkout |
| `/admin/hotel/bookings` | Bookings | All bookings |
| `/admin/hotel/reports` | Hotel Reports | Hotel analytics |
| `/admin/hotel/reports/stays` | Stay Reports | Stay history |
| `/admin/hotel/analytics-v2` | Analytics | Visual analytics |
| `/admin/hotel/silent-checkin/requests` | Silent Check-In | QR requests |
| `/admin/settings` | Settings | App settings |
| `/admin/profile` | Profile | User profile |
| `/admin/staff` | Staff | Staff management |
| `/admin/audit-trail` | Audit Trail | Activity log |

### 👷 Staff Routes (`/staff/*`)

| Path | Page | Description |
|------|------|-------------|
| `/staff` | Dashboard | Staff overview |
| `/staff/pos` | POS | Point of sale |
| `/staff/hotel/checkin` | Check-In | Guest check-in |
| `/staff/hotel/checkout` | Check-Out | Guest checkout |
| `/staff/hotel/bookings` | Bookings | View bookings |
| `/staff/hotel/customers` | Customers | View customers |
| `/staff/hotel/rooms` | Rooms | View rooms |

### 🌐 Public Routes

| Path | Page | Description |
|------|------|-------------|
| `/login` | Login | Admin login |
| `/staff/login` | Staff Login | Staff login |
| `/signup` | Signup | Create account |
| `/reset-password` | Reset Password | Password recovery |
| `/silent-checkin/form` | Silent Check-In | Guest self check-in |

---

## 🧪 Testing

### Run All Tests

```bash
cd backend
npm test
```

### Watch Mode

```bash
npm run test:watch
```

### Coverage Report

```bash
npm run test:coverage
```

### Test Structure

```
📂 backend/src/tests/
├── 📄 setup.ts           # Test config & in-memory MongoDB
├── 📄 authHelper.ts      # Auth test utilities
├── 📄 category.test.ts   # Category CRUD tests
├── 📄 item.test.ts       # Item CRUD tests
└── 📄 sale.test.ts       # Sale tests
```

---

## 🔄 CI/CD Pipeline

The project uses GitHub Actions for continuous integration and deployment.

### Pipeline Jobs

1. **🔧 Backend Job**
   - Install dependencies
   - Run linter
   - Run Jest tests (with MongoDB)
   - Build TypeScript

2. **🎨 Frontend Job**
   - Install dependencies
   - Run linter
   - Build Vite

3. **🐳 Docker Job**
   - Build backend image
   - Build frontend image

### Run CI Locally

```bash
# Backend
cd backend
npm ci && npm run lint && npm test && npm run build

# Frontend
cd frontend
npm ci && npm run lint && npm run build
```

---

## 🚀 Production Deployment

### Build Production Images

```bash
# Build all services
docker compose -f docker-compose.prod.yml build

# Or individually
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

| Service | Endpoint |
|---------|----------|
| 🔌 Backend | `GET /api/health` |
| 🖥️ Frontend | `GET /health` |
| 🍃 MongoDB | Internal ping |

---

## 📸 Screenshots

<details>
<summary>📊 Dashboard</summary>
<p>Real-time overview of MiniMart and Hotel operations with key metrics.</p>
</details>

<details>
<summary>🛒 POS System</summary>
<p>Modern, touch-friendly point of sale with category navigation and cart.</p>
</details>

<details>
<summary>🏨 Hotel Bookings</summary>
<p>Complete booking management with check-in, checkout, and payments.</p>
</details>

<details>
<summary>📈 Analytics</summary>
<p>30-day trends for occupancy, revenue, and performance metrics.</p>
</details>

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

Made with ❤️ for efficient hotel and retail management.

---

<div align="center">

**⭐ Star this repo if you find it helpful!**

</div>
