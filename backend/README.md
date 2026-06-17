# Campus Notification Engine - Production Backend

This folder contains the production-ready Node.js + Express backend designed for the **Campus Notification Platform**. It implements a clean, modular structure following industry best practices.

## 📂 Folder Structure

```
backend/
├── config/
│   ├── db.js             # Database setup (PostgreSQL with SQLite fallback)
│   ├── queue.js          # Queue setup (BullMQ with In-Memory fallback)
│   └── redis.js          # Redis setup (ioredis with In-Memory fallback)
├── controllers/
│   └── notification.controller.js  # Request/response logic
├── middleware/
│   ├── error.js          # Centralized error handler
│   └── logger.js         # Winston logger configuration
├── models/
│   ├── index.js          # DB Model registrations
│   └── notification.model.js # Notification database schema
├── routes/
│   └── notification.routes.js  # API routing table
├── services/
│   ├── email.service.js  # SMTP email sending simulation
│   ├── push.service.js   # Push notification sending simulation
│   ├── queue.worker.js   # Background worker (BullMQ / In-Memory worker)
│   └── redis.service.js  # Redis Cache-Aside & Invalidation layer
├── utils/
│   └── heap.js           # Bounded Priority Queue (Max-Heap) score solver
├── .env.example          # Sample environment variables
├── package.json          # Package dependencies
├── schema.sql            # Postgres SQL schema with composite index definitions
└── server.js             # Entrypoint
```

---

## 🚀 Getting Started

### 1. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
By default, the server runs on port `5000` and uses an **auto-created local SQLite database** and **in-memory caching/queuing**, allowing it to boot instantly without installing external database or queue servers!
To run in production-grade mode, configure PostgreSQL, Redis, and SMTP details in `.env`.

### 2. Install Dependencies
```bash
npm install
```

### 3. Run Development Server
```bash
npm run dev
```
The server will start on [http://localhost:5000](http://localhost:5000).
A seeder will run automatically on boot to seed mock placement, result, and event notifications in the database if it is empty.

---

## ⚡ API Endpoints

### Headers (All Requests)
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer your_secure_api_token_here"
}
```

### 1. GET `/api/notifications`
Fetches a paginated list of notifications for a student.
- **Query Params**:
  - `student_id` (default: `STU001`)
  - `page` (default: `1`)
  - `limit` (default: `6`)
  - `notification_type` (`Placement`, `Result`, `Event`)
  - `is_read` (`true`, `false`)

### 2. GET `/api/notifications/priority`
Calculates and returns the Top-10 prioritized notifications using the Bounded Max-Heap score algorithm:
- Formula: $score = Weight \times e^{-0.05 \times hours\_old}$
- **Query Params**:
  - `student_id` (default: `STU001`)
  - `limit` (default: `10`)
  - `notification_type` (Optional category filter)

### 3. PATCH `/api/notifications/:id/read`
Marks a single notification as read.
- **Request Body**:
  ```json
  { "student_id": "STU001" }
  ```

### 4. PATCH `/api/notifications/read-all`
Marks all unread notifications as read for a student.
- **Request Body**:
  ```json
  { "student_id": "STU001" }
  ```

### 5. POST `/api/notifications/bulk`
Ingests bulk notifications asynchronously. Adds independent jobs into the BullMQ background queue for workers to process.
- **Request Body**:
  ```json
  {
    "type": "Placement",
    "message": "Direct hiring drive for Adobe SDE-1 starts tomorrow.",
    "student_ids": ["STU001", "STU002"]
  }
  ```

---

## 🏆 Key Architecture Highlights

1. **Caching-Aside Pattern**: Requests to `/api/notifications` check Redis first. If it is a cache-miss, data is queried from database and stored in Redis with 5 minutes TTL.
2. **Cache Invalidation**: Marking notifications as read or adding new notifications automatically clears the cached query keys for the student to maintain consistency.
3. **Database Performance Indexing**: Defined composite index `(student_id, is_read, timestamp DESC)` to prevent sorting overheads and support millions of records.
4. **BullMQ Worker Queue**: Deconstructs bulk requests into single-student jobs. Email and mobile push notifications are handled by workers with auto-retries and exponential backoff, preventing failure cascades.
