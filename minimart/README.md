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
docker-compose up --build
```

### Services

| Service  | URL                   | Description     |
| -------- | --------------------- | --------------- |
| Frontend | http://localhost:5173 | React Admin App |
| Backend  | http://localhost:4000 | Express API     |
| MongoDB  | localhost:27017       | Database        |

### Stop Services

```bash
docker-compose down
```

### Stop and Remove Volumes

```bash
docker-compose down -v
```

---

## 📁 API Endpoints

| Method | Endpoint    | Description  |
| ------ | ----------- | ------------ |
| GET    | /api/health | Health check |

---

## 🛠️ Tech Stack

**Backend:**

- Node.js
- Express.js
- TypeScript
- Mongoose (MongoDB ODM)
- Morgan (HTTP logging)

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
