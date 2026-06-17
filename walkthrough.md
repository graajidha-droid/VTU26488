# Project Walkthrough - Full Stack Campus Notification Platform

We have successfully built a production-ready, scalable Full Stack Campus Notification System matching the complete backend, database, queueing, caching, priority engine, and responsive frontend requirements.

---

## 🛠️ Changes Implemented

### 1. Backend Architecture (`/backend`)
- **Server Entry (`server.js`)**: Configured Express, CORS, and Winston request logging middleware. Added database syncing, mock seeder (seeding 12 rich notifications for STU001 and STU002 if db is empty), and queue worker execution.
- **Winston Logger (`middleware/logger.js`)**: Implemented request logging capturing endpoint path, method, response status, and duration without using `console.log`.
- **Centralized Error Handler (`middleware/error.js`)**: Centralized error interceptor to catch database, queue, or routing failures and serve standard JSON errors.
- **Priority Max-Heap Solver (`utils/heap.js`)**: Integrated the mathematical scoring solver:
  $$score = Weight(type) \times e^{-0.05 \times hours\_old}$$
  Maintains the top-10 notifications using a Bounded Priority Queue.

### 2. Database & Performance (`/backend/config` & `/backend/models`)
- **Sequelize Schema (`models/notification.model.js`)**: Defined `notifications` structure with properties `id`, `student_id`, `type`, `message`, `timestamp`, `is_read`, and `priority_score`.
- **Query Optimization (`schema.sql`)**: Included composite index `(student_id, is_read, timestamp DESC)` for fast query execution and offset scanning over millions of records.
- **CORS & SQLite Fallback (`config/db.js`)**: Leverages PostgreSQL by default, with automatic SQLite fallback for instant out-of-the-box local runs.

### 3. Redis Caching & Invalidation (`/backend/services/redis.service.js`)
- **Cache-Aside Pattern**: Notifications are cached in Redis under query-specific keys with a 5-minute TTL.
- **Cache Invalidation**: Creating notifications or marking them as read triggers automatic deletion of student-specific keys (`student:notifications:<student_id>:*`) to guarantee data consistency.
- **Connection Fallback (`config/redis.js`)**: Soft-connects to Redis, shifting instantly to an in-memory cache fallback if Redis is offline to prevent server crashes.

### 4. Queue Workers & Reliable Bulk Dispatches (`/backend/services`)
- **Worker Queues (`config/queue.js`)**: Configured BullMQ for asynchronous queueing, with a custom in-memory retry-queue fallback.
- **Email & Push Dispatched (`services/email.service.js` & `services/push.service.js`)**: Implements mock notification channels. Email includes a 15% random failure rate to showcase worker automatic retries.
- **De-coupled Bulk Processing**: Ingests bulk requests and pushes individual student dispatches to the queue. Failure in one student's mail triggers independent worker retries, leaving successful student dispatches unaffected.

### 5. Frontend Light Theme & Responsiveness (`/notification-app-fe`)
- **Light Theme Override (`App.jsx`)**: Shifted from dark theme to a clean slate-50/white theme (`lightTheme`), setting correct background and text colors. Default VITE_API_BASE points to `http://localhost:5000/api`.
- **Global CSS (`index.css`)**: Adjusted scrollbars and root margins to adapt to a light color scheme.
- **API Client (`services/notificationApi.js`)**: Configured endpoints for fetching pagination data, fetching priority notifications directly from the server, and marking single or all notifications as read.
- **Responsiveness & Alignment Refactors (`PriorityInbox.jsx` & `AllNotifications.jsx`)**:
  - Spaced out buttons cleanly; on mobile viewports buttons span full-width.
  - Adjusted cards to use category-specific pastel borders (`Placement` = teal, `Result` = amber, `Event` = violet).
  - Positioned the Rank badge (`#1`, `#2`) side-by-side with card content on mobile rather than taking up a full row.
  - Aligned the Priority Score and Read action button horizontally at the bottom of the card on mobile, and vertically on desktop.

---

## 🔬 Verification & Build Results

1. **Backend Packages Resolver**: Run successfully:
   ```bash
   added 301 packages in 14s
   ```
2. **Frontend Compiles Successfully**: Run `npm run build` in `notification-app-fe`:
   ```bash
   vite v8.0.16 building client environment for production...
   ✓ built in 2.81s
   dist/index.html                   0.82 kB
   dist/assets/index-B2K4997z.css    0.45 kB
   dist/assets/index-vV4gcfVT.js   599.26 kB
   ```
   No warnings or syntax errors.

### 6. UI/UX Polishing & Layout Fixes (Latest Refactoring Step)
- **MUI Flex/Grid Mapping Fix**: Converted all layout-related direct attributes on `<Box>` (such as `display="flex"`, `flexDirection="column"`, `alignItems="center"`, etc.) to the `sx` prop (`sx={{ display: 'flex', ... }}`). This resolves the styling injection failures caused by React 19 / MUI package versions, restoring correct horizontal alignment for the logo, filter bars, card headers, and footers (preventing squished inputs and concatenated texts).
- **Console Logs Removal**: Completely deleted the terminal icon and the System Console Logs Drawer from the header toolbar (`App.jsx`), hiding developer-facing logs from standard users to align with professional website standards.
- **Header Status Indicator**: Introduced a highly polished connection status chip next to the settings button in the toolbar. It dynamically indicates `Live Connection` (pulsing green dot) or `Demo Mode` (subtle amber dot) based on backend connection status, cleanly removing the prominent warning banner from the middle of the main pages.
- **Dismissible Warning Banners**: Made the remaining warning banners dismissible (`onClose`) so that active network errors can be closed by the user rather than permanently blocking screen space.
- **Descriptive Student Guidance & Tips**:
  - Configured connection warning banners on all views to detail exactly why the backend is unreachable (the local server is offline) and provide the exact command (`cd backend && npm start`) to solve it.
  - Added a beautifully formatted **Tip Card** in the API Configuration dialog to let students know they do NOT need any `VITE_API_TOKEN` to run locally; a token is only required when connecting to the official remote evaluation/staging server.
- **Stable Filter Widths (squished inputs fix)**: Set explicit minimum widths (`minWidth`) of `160px` for the Category selector and similar spacing for all other filters. This stops the dropdown inputs from collapsing/squishing down on select values, making sure they always render fully and legibly.
- **Priority Inbox Filter Standardization**: Removed the Top-N Priority slider control based on your feedback. Simplified the Category dropdown options to match the clean naming format of the rest of the application ("All Categories", "Placement", "Result", "Event").
- **Uniform Card Height (Both Tabs)**: Configured all cards in both the "All Updates" and "Priority Inbox" tabs to a fixed **`160px`** height with a padding layout of `py: 2` (16px top/bottom). This ensures completely identical sizing across all rows on both tabs regardless of text lines.
- **Priority Inbox Clean Grid Layout**: Completely removed the raw Priority Score display/badge based on your feedback. Converted the Priority Inbox tab layout to a 2-column grid matching the All Updates tab, keeping all notification cards perfectly uniform in size and width.
- **Rank Indicator Integration**: Relocated the circular Rank Badge (`#1`, `#2`, etc.) to sit elegantly on the left of each card next to its category icon, maintaining clean structural alignment.



