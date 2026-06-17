# Campus Notification Platform
### Afford Medical Technologies — Full Stack Implementation & Evaluation

A production-ready, high-performance, and scalable **Full Stack Campus Notification System** built using **React (Frontend)**, **Node.js + Express (Backend)**, **PostgreSQL (Database)**, and **Redis (Caching & Queueing)**.

---

## 📂 Project Structure

```
VTU26488_AFFORD/
├── backend/                    # Production Node.js + Express Backend
│   ├── config/                 # DB, Redis, and Queue setup
│   ├── controllers/            # Controller endpoints (Priority Inbox, Caching)
│   ├── middleware/             # Winston request logger, Error handlers
│   ├── models/                 # Sequelize schemas and indexes
│   ├── routes/                 # Express Router mappings
│   ├── services/               # Caching-Aside, Workers, Mail & Push services
│   ├── utils/                  # Max-Heap scoring algorithms
│   ├── schema.sql              # Production SQL schema & performance indexes
│   └── server.js               # Express Server Entry point
├── notification-app-fe/        # React + Material UI Premium Light Frontend
│   ├── src/
│   │   ├── App.jsx             # Shell Navigation and routing
│   │   ├── pages/
│   │   │   ├── AllNotifications.jsx  # Pagination & category/status filters
│   │   │   └── PriorityInbox.jsx     # Live Top-N Priority Inbox
│   │   ├── services/
│   │   │   └── notificationApi.js    # API Client interfacing with backend
│   │   ├── utils/
│   │   │   ├── heap.js          # Client-side heap fallback
│   │   │   └── logger.js        # Logging system tracking
│   │   └── index.css           # Global typography and light theme
└── README.md                   # Project documentation
```

---

## ⚡ Key System Features

### 1. High-Performance Caching
- **Cache-Aside Pattern**: Fetched notifications are cached in Redis under query-specific keys.
- **Cache Invalidation**: Writing new notifications or marking notifications as read purges the student's cache keys automatically to maintain data consistency.
- **Database Index Optimization**: Composite index `(student_id, is_read, timestamp DESC)` ensures query response times remain under 10ms for millions of records.

### 2. Asynchronous Bulk Processing
- **Queueing (BullMQ)**: Bulk notification dispatches are ingested as single-student jobs in background worker queues.
- **Email & Push notifications**: Dispatched asynchronously by background workers. Email issues (SMTP timeouts) trigger isolated retries with backoffs, leaving successful student dispatches unaffected.

### 3. Priority Inbox Algorithm
- **Scoring**: $score = Weight(type) \times e^{-0.05 \times hours\_old}$
- **Weights**: `Placement` = 3, `Result` = 2, `Event` = 1
- **Bounded Max-Heap**: Maintained on the server to retrieve top-10 priority updates in $O(M \log N)$ time, and fallback to client-side computation in demo mode.

### 4. Premium Responsive UI
- Developed using **Material UI** following clean, white theme guidelines.
- Responsive grids and card layouts (rank badge aligned neatly beside headers, score and action toggles aligned horizontally on mobile screens).
- Real-time logging console drawer for debugging Winston system logs directly in the browser.

---

## 🚀 Running the System

### 1. Start the Backend
```bash
cd backend
npm install
npm start
```
*Note: If PostgreSQL/Redis are not active, the backend automatically boots using SQLite and In-Memory queue/cache fallbacks. Mock data is seeded automatically.*

### 2. Start the Frontend
```bash
cd notification-app-fe
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.
- Configure backend endpoints dynamically via the settings gear icon in the header.
