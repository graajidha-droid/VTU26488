# Notification System Design
## Campus Notification Platform — Afford Medical Technologies

---

# Stage 1

## Overview

The Campus Notification Platform serves real-time updates to students about **Placements**, **Events**, and **Results**. The REST API is designed around standard RESTful principles with predictable naming, consistent JSON schemas, and a real-time push mechanism.

---

## Core Actions the Notification Platform Must Support

1. **Fetch all notifications** for a student (with pagination and filtering)
2. **Fetch unread notifications** for a student
3. **Mark a notification as read** (single or bulk)
4. **Fetch a single notification** by ID
5. **Create a notification** (admin/system use — broadcast or targeted)
6. **Broadcast a notification** to all students simultaneously
7. **Subscribe to real-time notifications** (live push delivery)

---

## REST API Endpoints

### Base URL
```
https://api.campus-notify.affordmed.com/v1
```

### Headers (All Requests)
```json
{
  "Content-Type": "application/json",
  "Accept": "application/json",
  "Authorization": "Bearer <token>",
  "X-Request-ID": "<uuid>"
}
```

---

### 1. GET /notifications

Fetch paginated list of notifications for the authenticated student.

**Query Parameters:**

| Parameter         | Type    | Required | Description                              |
|-------------------|---------|----------|------------------------------------------|
| `page`            | integer | No       | Page number (default: 1)                 |
| `limit`           | integer | No       | Results per page (default: 20, max: 100) |
| `notification_type` | string | No      | Filter: `Event`, `Result`, `Placement`   |
| `is_read`         | boolean | No       | Filter by read status                    |

**Request Headers:**
```json
{
  "Authorization": "Bearer <token>",
  "Accept": "application/json"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "d146095a-0d86-4a34-9e69-3900a14576bc",
        "type": "Placement",
        "message": "CSX Corporation is hiring — 3 openings for CSE/IT",
        "is_read": false,
        "created_at": "2026-04-22T17:51:30Z",
        "metadata": {
          "company": "CSX Corporation",
          "deadline": "2026-04-30T00:00:00Z"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 152,
      "total_pages": 8
    }
  }
}
```

---

### 2. GET /notifications/:id

Fetch a single notification by its ID.

**Path Parameters:**

| Parameter | Type   | Required | Description         |
|-----------|--------|----------|---------------------|
| `id`      | string | Yes      | Notification UUID   |

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "d146095a-0d86-4a34-9e69-3900a14576bc",
    "type": "Placement",
    "message": "CSX Corporation is hiring — 3 openings for CSE/IT",
    "is_read": false,
    "created_at": "2026-04-22T17:51:30Z",
    "metadata": {}
  }
}
```

**Response (404 Not Found):**
```json
{
  "success": false,
  "error": {
    "code": "NOTIFICATION_NOT_FOUND",
    "message": "Notification with the given ID does not exist."
  }
}
```

---

### 3. GET /notifications/unread

Fetch all unread notifications for the authenticated student.

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "unread_count": 5,
    "notifications": [ /* same schema as GET /notifications */ ]
  }
}
```

---

### 4. PATCH /notifications/:id/read

Mark a specific notification as read.

**Request Body:** *(none required)*

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "d146095a-0d86-4a34-9e69-3900a14576bc",
    "is_read": true,
    "read_at": "2026-04-22T18:00:00Z"
  }
}
```

---

### 5. PATCH /notifications/read-all

Mark all notifications as read for the authenticated student.

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "updated_count": 12
  }
}
```

---

### 6. POST /notifications

Create a new notification (admin/system use — targeted to a specific student or group).

**Request Body:**
```json
{
  "type": "Placement",
  "message": "Amazon SDE Internship drive on 2026-05-10",
  "target": {
    "scope": "targeted",
    "student_ids": ["STU001", "STU002"]
  },
  "metadata": {
    "company": "Amazon",
    "deadline": "2026-05-01T00:00:00Z"
  }
}
```

**JSON Schema:**

| Field          | Type   | Required | Values                              |
|----------------|--------|----------|-------------------------------------|
| `type`         | enum   | Yes      | `"Event"`, `"Result"`, `"Placement"`|
| `message`      | string | Yes      | Max 500 characters                  |
| `target.scope` | enum   | Yes      | `"targeted"`, `"broadcast"`         |
| `student_ids`  | array  | Conditional | Required if scope = `"targeted"` |
| `metadata`     | object | No       | Any additional key-value pairs      |

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "notification_id": "new-uuid-here",
    "created_at": "2026-04-22T18:05:00Z",
    "delivery_status": "queued"
  }
}
```

---

### 7. POST /notifications/broadcast

Broadcast a notification to all students simultaneously.

**Request Body:**
```json
{
  "type": "Event",
  "message": "Annual Tech Fest on May 20th — Register Now!",
  "metadata": {
    "event_date": "2026-05-20T10:00:00Z",
    "venue": "Main Auditorium"
  }
}
```

**Response (202 Accepted):**
```json
{
  "success": true,
  "data": {
    "job_id": "broadcast-job-uuid",
    "status": "processing",
    "estimated_recipients": 50000,
    "message": "Broadcast job accepted and queued for processing."
  }
}
```

---

## Real-Time Notification Mechanism

### Chosen Approach: **Server-Sent Events (SSE)**

SSE is preferred over WebSockets for this use case because:
- Notifications are **one-directional** (server → client only)
- SSE is simpler, uses standard HTTP, and handles reconnections automatically
- No additional infrastructure needed (unlike WebSocket servers)

### SSE Endpoint

```
GET /notifications/stream
```

**Headers:**
```
Accept: text/event-stream
Cache-Control: no-cache
Authorization: Bearer <token>
```

**Server Response (streaming):**
```
Content-Type: text/event-stream

event: notification
data: {"id":"uuid","type":"Placement","message":"TCS hiring!","created_at":"2026-04-22T17:51:30Z"}

event: ping
data: {"ts":"2026-04-22T17:52:00Z"}
```

**Client-Side (JavaScript):**
```javascript
const eventSource = new EventSource('/notifications/stream', {
  headers: { Authorization: `Bearer ${token}` }
});

eventSource.addEventListener('notification', (e) => {
  const notification = JSON.parse(e.data);
  // Update UI
});
```

---

# Stage 2

## Database Choice: **PostgreSQL**

### Why PostgreSQL?

| Criteria             | PostgreSQL                              | MongoDB                          |
|----------------------|-----------------------------------------|----------------------------------|
| Schema               | Strict schema — consistent data         | Flexible but inconsistent risk   |
| Relationships        | Native FK constraints, JOIN support     | Manual references                |
| Querying             | Powerful SQL, window functions          | Aggregation pipeline (complex)   |
| ACID Compliance      | Full ACID                               | ACID at document level only      |
| Volume scaling       | Partitioning, read replicas             | Sharding                         |
| Notification queries | Excellent — indexed, filtered queries   | Good but inconsistent schema risk|

PostgreSQL is ideal because we have **structured, relational data** (students ↔ notifications), and need reliable read/write with complex queries.

---

## Database Schema

```sql
-- Students table
CREATE TABLE students (
  id          VARCHAR(36)  PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(255) NOT NULL,
  email       VARCHAR(255) NOT NULL UNIQUE,
  department  VARCHAR(100),
  year        INTEGER,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Notification type enum
CREATE TYPE notification_type AS ENUM ('Event', 'Result', 'Placement');

-- Notifications table (stores each unique notification once)
CREATE TABLE notifications (
  id          VARCHAR(36)      PRIMARY KEY DEFAULT gen_random_uuid(),
  type        notification_type NOT NULL,
  message     VARCHAR(500)     NOT NULL,
  metadata    JSONB            DEFAULT '{}',
  created_at  TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- Student-Notification mapping (tracks per-student read state)
CREATE TABLE student_notifications (
  id              SERIAL       PRIMARY KEY,
  student_id      VARCHAR(36)  NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  notification_id VARCHAR(36)  NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  is_read         BOOLEAN      NOT NULL DEFAULT FALSE,
  read_at         TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, notification_id)
);

-- Indexes
CREATE INDEX idx_sn_student_id       ON student_notifications(student_id);
CREATE INDEX idx_sn_student_unread   ON student_notifications(student_id, is_read) WHERE is_read = FALSE;
CREATE INDEX idx_notif_type          ON notifications(type);
CREATE INDEX idx_notif_created_at    ON notifications(created_at DESC);
CREATE INDEX idx_sn_composite        ON student_notifications(student_id, is_read, delivered_at DESC);
```

---

## Problems as Data Volume Increases

| Problem                     | Cause                                      | Solution                                    |
|-----------------------------|--------------------------------------------|---------------------------------------------|
| Slow read queries           | Full table scans on large tables           | Composite indexes, query optimization       |
| Large `student_notifications` table | 50k students × 5M notifications  | Table partitioning by `delivered_at`        |
| Write bottleneck (broadcast)| 50k INSERTs in a single transaction        | Async bulk insert via message queue         |
| High DB connection load     | Many students fetching at once             | Connection pooling (PgBouncer), caching     |
| Storage growth              | Unbounded notification records             | Archival policy — move old records to cold storage |

---

## SQL Queries

### 1. Get unread notifications for a student
```sql
SELECT
  n.id,
  n.type,
  n.message,
  n.created_at,
  sn.is_read,
  sn.delivered_at
FROM student_notifications sn
JOIN notifications n ON sn.notification_id = n.id
WHERE sn.student_id = $1
  AND sn.is_read = FALSE
ORDER BY n.created_at DESC
LIMIT 20 OFFSET 0;
```

### 2. Get all notifications for a student (paginated)
```sql
SELECT
  n.id,
  n.type,
  n.message,
  n.created_at,
  sn.is_read
FROM student_notifications sn
JOIN notifications n ON sn.notification_id = n.id
WHERE sn.student_id = $1
ORDER BY n.created_at DESC
LIMIT $2 OFFSET $3;
```

### 3. Get notifications by type for a student
```sql
SELECT
  n.id,
  n.type,
  n.message,
  n.created_at,
  sn.is_read
FROM student_notifications sn
JOIN notifications n ON sn.notification_id = n.id
WHERE sn.student_id = $1
  AND n.type = $2
ORDER BY n.created_at DESC
LIMIT $3 OFFSET $4;
```

---

# Stage 3

## Query Analysis

```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt ASC;
```

### Is this query accurate?

**Partially.** The logic (fetch unread for a student, ordered by time) is correct in intent, but it has significant problems:

---

### Why is it slow?

1. **`SELECT *`** — Fetches all columns including potentially large `metadata` JSONB fields. Only needed columns should be selected.
2. **No index on `(studentID, isRead, createdAt)`** — With 5,000,000 rows, a full table scan is performed for every query.
3. **`ORDER BY createdAt ASC`** — Without an index supporting this sort, PostgreSQL must sort all matched rows in memory.
4. **Single denormalized table** — Storing studentID directly in notifications means every notification is duplicated per student, causing massive table bloat.

### Likely Computation Cost (Without Index):
- Full sequential scan: **O(N)** where N = 5,000,000 rows
- Sort operation: **O(M log M)** where M = matched rows for that student
- Estimated time: **2–10 seconds** per query under load

---

### Fix: Add a Composite Index

```sql
-- Composite index to cover the WHERE clause and ORDER BY
CREATE INDEX idx_notifications_student_unread_date
  ON notifications(studentID, isRead, createdAt ASC)
  WHERE isRead = false;
```

With this index, the query becomes an **Index Scan** — O(log N + K) where K = results returned.

**Optimized query:**
```sql
SELECT
  id,
  type,
  message,
  createdAt,
  isRead
FROM notifications
WHERE studentID = 1042
  AND isRead = false
ORDER BY createdAt ASC
LIMIT 20;
```

---

### Should we add indexes on every column?

**No — this is bad advice.** Reasons:

1. **Write penalty**: Every INSERT/UPDATE/DELETE must update ALL indexes. With 50k students broadcasting, this causes severe write slowdowns.
2. **Storage cost**: Each index takes disk space proportional to the table size.
3. **Query planner confusion**: Too many indexes can make PostgreSQL choose a suboptimal plan.
4. **Most columns are never filtered**: Indexing unqueried columns wastes resources entirely.

**Rule**: Only index columns that appear in `WHERE`, `JOIN`, or `ORDER BY` clauses in frequent queries.

---

### Query: Students who got a Placement notification in the last 7 days

```sql
SELECT DISTINCT
  sn.student_id,
  s.name,
  s.email,
  n.message,
  n.created_at
FROM student_notifications sn
JOIN notifications n ON sn.notification_id = n.id
JOIN students s ON sn.student_id = s.id
WHERE n.type = 'Placement'
  AND n.created_at >= NOW() - INTERVAL '7 days'
ORDER BY n.created_at DESC;
```

*If using the flat schema from the original query:*
```sql
SELECT DISTINCT studentID
FROM notifications
WHERE notificationType = 'Placement'
  AND createdAt >= NOW() - INTERVAL '7 days';
```

---

# Stage 4

## Problem

Notifications are being **fetched on every page load** for every student. With 50,000 concurrent students, this hammers the database directly, causing:
- High DB CPU and connection exhaustion
- Slow response times (bad UX)
- Cascading failures under spike loads

---

## Solutions & Tradeoffs

### Strategy 1: Caching with Redis ⭐ (Highest Impact)

**How:** Cache the notification list per student in Redis with a short TTL (e.g., 30 seconds).

```
Client → API → Redis Cache hit? → Return cached data
                              miss? → DB query → Cache result → Return
```

**Implementation:**
```javascript
const cacheKey = `notifications:student:${studentId}:page:${page}`;
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);

const data = await db.query(...);
await redis.setEx(cacheKey, 30, JSON.stringify(data)); // 30s TTL
return data;
```

| Tradeoff | Detail |
|----------|--------|
| ✅ Pros | Drastic reduction in DB load (90%+ cache hit rate) |
| ✅ Pros | Sub-millisecond response time |
| ❌ Cons | Slight data staleness (up to 30 seconds) |
| ❌ Cons | Cache invalidation complexity when new notification arrives |

---

### Strategy 2: Pagination + Lazy Loading

**How:** Never load all notifications at once. Load 20 per page, and use infinite scroll or pagination.

| Tradeoff | Detail |
|----------|--------|
| ✅ Pros | Reduces payload size dramatically |
| ✅ Pros | Faster initial load |
| ❌ Cons | Doesn't reduce DB calls if all users page-load simultaneously |

---

### Strategy 3: Replace Polling with Server-Sent Events (SSE) / WebSockets

**How:** Instead of fetching on every page load, establish a persistent SSE connection. Server **pushes** new notifications as they arrive.

| Tradeoff | Detail |
|----------|--------|
| ✅ Pros | Eliminates repetitive page-load DB queries |
| ✅ Pros | True real-time — no delay |
| ❌ Cons | Requires persistent connections — memory overhead per connected student |
| ❌ Cons | Load balancer must support sticky sessions or pub/sub (Redis pub/sub) |

---

### Strategy 4: Read Replicas for DB

**How:** Add PostgreSQL read replicas. Route all SELECT queries to replicas, writes to primary.

| Tradeoff | Detail |
|----------|--------|
| ✅ Pros | Horizontally scales read throughput |
| ❌ Cons | Replication lag may show stale data |
| ❌ Cons | Increased infrastructure cost |

---

### Strategy 5: DB Connection Pooling (PgBouncer)

**How:** Place PgBouncer between API and PostgreSQL to pool and reuse connections.

| Tradeoff | Detail |
|----------|--------|
| ✅ Pros | Prevents connection exhaustion (PostgreSQL default max_connections = 100) |
| ✅ Pros | Zero code change required |
| ❌ Cons | Doesn't reduce query count — only connection count |

---

### Recommended Stack

```
Client (React) → API Server → Redis Cache → PostgreSQL (with PgBouncer)
                            ↓ (cache miss only)
                        PostgreSQL Read Replica
                            ↑
                       SSE for real-time push
```

---

# Stage 5

## Shortcomings in the Original Implementation

```python
function notify_all(student_ids: array, message: string):
    for student_id in student_ids:
        send_email(student_id, message)   # calls Email API
        save_to_db(student_id, message)   # DB insert
        push_to_app(student_id, message)  # real-time push
```

### Problems Identified

1. **Synchronous serial loop**: Processing 50,000 students one by one is extremely slow. Each iteration waits for email send + DB write + push before moving to the next.
2. **No error handling**: If `send_email` fails at student 200, the loop crashes — remaining 49,800 students never get notified.
3. **No retry mechanism**: Transient email failures are permanent failures.
4. **Tight coupling**: DB insert and email send are coupled — if email fails, should DB still record it? Currently unclear.
5. **Blocking main thread**: 50k iterations × (email latency + DB write) blocks the server entirely.
6. **No progress tracking**: No way to know how many succeeded/failed.
7. **No idempotency**: Re-running the function would create duplicate notifications.

---

## What Happened: 200 Failed Emails?

The `send_email` call failed for 200 students midway. Since there's no retry, those 200 students never received emails AND the loop may have stopped entirely (depending on error handling).

**Immediate fix**: Identify failed `student_id`s from logs, retry only those via a separate mechanism.

---

## Redesigned Architecture

### Approach: Asynchronous Message Queue (Bull + Redis)

```
notify_all() → Enqueue job per student → Worker pool processes concurrently
                                        → Retry on failure (exponential backoff)
                                        → Log success/failure per student
```

**Should DB save and email happen together?**
**No — they should be independent, parallel async operations.**

- DB insert should happen **immediately** (fast, reliable, idempotent)
- Email send should happen **asynchronously** in a background job queue (slower, external dependency, failure-prone)
- This ensures students always have the notification in-app, even if email fails

---

## Revised Pseudocode

```
function notify_all(student_ids: array, message: string, notification_type: string):
    job_id = generate_uuid()
    
    # Step 1: Bulk insert all notifications to DB immediately (fast, reliable)
    batch_insert_to_db(student_ids, message, notification_type, job_id)
    
    # Step 2: Enqueue email jobs for async processing (non-blocking)
    for student_id in student_ids:
        enqueue_job(
            queue    = "email_queue",
            payload  = { student_id, message, notification_type, job_id },
            retries  = 3,
            backoff  = exponential(base=2s, max=30s)
        )
    
    # Step 3: Enqueue real-time push jobs
    for student_id in student_ids:
        enqueue_job(
            queue   = "push_queue",
            payload = { student_id, message, notification_type },
            retries = 2
        )
    
    log_info("notify_all queued", { job_id, total: len(student_ids) })
    return { job_id, status: "queued", total: len(student_ids) }


# Email Worker (runs in parallel — N workers)
function email_worker(job):
    try:
        result = send_email(job.student_id, job.message)
        log_info("Email sent", { student_id: job.student_id, job_id: job.job_id })
        mark_email_delivered_in_db(job.student_id, job.job_id)
    catch error:
        log_error("Email failed", { student_id: job.student_id, error, attempt: job.attempt })
        if job.attempt < job.max_retries:
            raise RetryableError(error)   # Queue retries automatically
        else:
            mark_email_failed_in_db(job.student_id, job.job_id)
            alert_admin(job.student_id, error)


# Push Worker
function push_worker(job):
    try:
        push_to_app(job.student_id, job.message)
        log_info("Push delivered", { student_id: job.student_id })
    catch error:
        log_error("Push failed", { student_id: job.student_id, error })
```

---

### Key Improvements

| Issue | Fix |
|-------|-----|
| Serial loop | Parallel worker pool (e.g., 50 concurrent workers) |
| No error handling | Try/catch with structured logging |
| No retry | 3 retries with exponential backoff |
| Coupled operations | DB insert immediate, email async |
| No idempotency | `job_id` prevents duplicate processing |
| No progress tracking | Per-student status tracked in DB |

---

# Stage 6

## Priority Inbox — Approach

### Priority Scoring Formula

```
score(notification) = weight(type) × recency_factor(timestamp)
```

Where:
- `weight`: Placement = 3, Result = 2, Event = 1
- `recency_factor`: Exponential decay — `e^(-λ × hours_old)` where λ = 0.05

### Why a Max-Heap?

As new notifications keep coming in, we need efficient **top-N extraction**. A max-heap (priority queue):
- Insertion: **O(log n)**
- Extract top N: **O(N log n)**
- Always maintains ordering without full re-sort

This means when a new notification arrives, we can insert it in O(log n) and the heap stays sorted — much better than sorting the full array each time (O(n log n)).

### Maintaining Top 10 Efficiently (Bounded Max-Heap)

Keep a **fixed-size max-heap of size N**:
- When a new notification arrives, compute its score
- If score > min score in heap → replace the min with new notification
- This gives O(log N) updates regardless of total notification volume

See the working implementation in `stage6/priority_inbox.js`.
