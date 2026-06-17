/**
 * Stage 6 — Priority Inbox
 * Affordmed Campus Notification Platform
 *
 * Fetches notifications from the Notification API and computes
 * a priority score for each using:
 *   score = weight(type) × recency_factor(timestamp)
 *
 * Uses a Max-Heap to efficiently maintain top-N notifications.
 * As new notifications stream in, the heap is updated in O(log N).
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const axios = require("axios");
const { logger, logApiCall, logPriorityComputation } = require("../middleware/logger");

// ─── Configuration ────────────────────────────────────────────────────────────

const API_BASE_URL = process.env.API_BASE_URL || "http://4.224.186.213/evaluation-service";
const API_TOKEN    = process.env.API_TOKEN || "";
const DEFAULT_TOP_N = 10;

// Weight by notification type (Placement > Result > Event)
const TYPE_WEIGHTS = {
  Placement: 3,
  Result:    2,
  Event:     1,
};

// Recency decay constant (higher = faster decay)
const LAMBDA = 0.05;

// ─── Priority Score Calculation ───────────────────────────────────────────────

/**
 * Compute a priority score for a notification.
 * score = weight(type) × e^(-λ × hours_since_created)
 *
 * @param {Object} notification - { Type, Timestamp, ... }
 * @returns {number} priority score
 */
function computeScore(notification) {
  const weight = TYPE_WEIGHTS[notification.Type] || 1;
  const createdAt = new Date(notification.Timestamp);
  const hoursOld = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60);
  const recencyFactor = Math.exp(-LAMBDA * hoursOld);
  return weight * recencyFactor;
}

// ─── Max-Heap Implementation ──────────────────────────────────────────────────

class MaxHeap {
  constructor() {
    this.heap = [];
  }

  size() {
    return this.heap.length;
  }

  peek() {
    return this.heap[0] || null;
  }

  /** Returns the item with the MINIMUM score (used for bounded heap) */
  peekMin() {
    if (this.heap.length === 0) return null;
    // Leaves are at the bottom half of the heap
    let minIdx = Math.floor(this.heap.length / 2);
    for (let i = minIdx + 1; i < this.heap.length; i++) {
      if (this.heap[i].score < this.heap[minIdx].score) {
        minIdx = i;
      }
    }
    return { item: this.heap[minIdx], index: minIdx };
  }

  insert(item) {
    this.heap.push(item);
    this._bubbleUp(this.heap.length - 1);
  }

  extractMax() {
    if (this.heap.length === 0) return null;
    const max = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this._siftDown(0);
    }
    return max;
  }

  removeAtIndex(index) {
    const last = this.heap.pop();
    if (index < this.heap.length) {
      this.heap[index] = last;
      this._bubbleUp(index);
      this._siftDown(index);
    }
  }

  _bubbleUp(index) {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.heap[parent].score < this.heap[index].score) {
        [this.heap[parent], this.heap[index]] = [this.heap[index], this.heap[parent]];
        index = parent;
      } else break;
    }
  }

  _siftDown(index) {
    const n = this.heap.length;
    while (true) {
      let largest = index;
      const left  = 2 * index + 1;
      const right = 2 * index + 2;
      if (left < n  && this.heap[left].score  > this.heap[largest].score) largest = left;
      if (right < n && this.heap[right].score > this.heap[largest].score) largest = right;
      if (largest !== index) {
        [this.heap[largest], this.heap[index]] = [this.heap[index], this.heap[largest]];
        index = largest;
      } else break;
    }
  }

  /** Extract all items in sorted order (highest score first) */
  toSortedArray() {
    const copy = new MaxHeap();
    copy.heap = [...this.heap];
    const result = [];
    while (copy.size() > 0) result.push(copy.extractMax());
    return result;
  }
}

// ─── Bounded Priority Queue (maintains exactly top-N) ────────────────────────

class BoundedPriorityQueue {
  constructor(maxSize) {
    this.maxSize = maxSize;
    this.heap = new MaxHeap();
  }

  /**
   * Insert a scored notification. If queue is full, only insert if
   * this item has a higher score than the current minimum.
   */
  insert(scoredNotification) {
    if (this.heap.size() < this.maxSize) {
      this.heap.insert(scoredNotification);
    } else {
      const minEntry = this.heap.peekMin();
      if (minEntry && scoredNotification.score > minEntry.item.score) {
        this.heap.removeAtIndex(minEntry.index);
        this.heap.insert(scoredNotification);
      }
    }
  }

  getTopN() {
    return this.heap.toSortedArray();
  }

  size() {
    return this.heap.size();
  }
}

// ─── API Fetcher ──────────────────────────────────────────────────────────────

/**
 * Fetch notifications from the Affordmed Notification API.
 * Supports pagination via `page` and `limit` params.
 */
async function fetchNotifications(page = 1, limit = 50, type = null) {
  const params = { page, limit };
  if (type) params.notification_type = type;

  const endpoint = `${API_BASE_URL}/notifications`;

  try {
    const response = await axios.get(endpoint, {
      params,
      headers: {
        Authorization: `Bearer ${API_TOKEN}`,
        Accept: "application/json",
      },
      timeout: 10000,
    });

    logApiCall(endpoint, params, "success");
    return response.data.notifications || [];
  } catch (error) {
    logApiCall(endpoint, params, "error", error);
    logger.error("Failed to fetch notifications", {
      status: error.response?.status,
      message: error.message,
    });
    return [];
  }
}

/**
 * Fetch all available notifications (auto-paginate).
 */
async function fetchAllNotifications() {
  logger.info("Starting notification fetch — auto-paginating...");
  let all = [];
  let page = 1;
  const limit = 100;

  while (true) {
    const batch = await fetchNotifications(page, limit);
    if (!batch || batch.length === 0) break;
    all = all.concat(batch);
    logger.info(`Fetched page ${page}: ${batch.length} notifications (total so far: ${all.length})`);
    if (batch.length < limit) break; // Last page
    page++;
  }

  logger.info(`Total notifications fetched: ${all.length}`);
  return all;
}

// ─── Priority Inbox Engine ────────────────────────────────────────────────────

/**
 * Compute the Priority Inbox — top N notifications by priority score.
 *
 * @param {Array} notifications - Raw notifications from API
 * @param {number} topN - How many top notifications to return
 * @returns {Array} Sorted array of top-N scored notifications
 */
function computePriorityInbox(notifications, topN = DEFAULT_TOP_N) {
  logger.info(`Computing priority inbox: topN=${topN}, input=${notifications.length}`);

  const queue = new BoundedPriorityQueue(topN);

  for (const notif of notifications) {
    const score = computeScore(notif);
    queue.insert({ ...notif, score: parseFloat(score.toFixed(6)) });
  }

  const result = queue.getTopN();
  logPriorityComputation(notifications.length, result.length, topN);
  return result;
}

// ─── Display Helpers ─────────────────────────────────────────────────────────

function printDivider(char = "─", width = 70) {
  console.log(char.repeat(width));
}

function printPriorityInbox(topNotifications, topN) {
  printDivider("═");
  console.log(`  🔔  PRIORITY INBOX — TOP ${topN} NOTIFICATIONS`);
  console.log(`  📊  Scoring: Placement(×3) > Result(×2) > Event(×1) × Recency`);
  printDivider("═");

  topNotifications.forEach((n, idx) => {
    const typeEmoji = { Placement: "💼", Result: "📝", Event: "🎉" }[n.Type] || "📬";
    const ts = new Date(n.Timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

    console.log(`\n  #${idx + 1}  ${typeEmoji}  [${n.Type.toUpperCase()}]`);
    console.log(`      Message   : ${n.Message}`);
    console.log(`      ID        : ${n.ID}`);
    console.log(`      Timestamp : ${ts}`);
    console.log(`      Score     : ${n.score.toFixed(4)}`);
    printDivider("─", 50);
  });
}

// ─── Simulate Incoming Notifications ─────────────────────────────────────────

/**
 * Simulate new notifications streaming in and show how the
 * bounded heap updates efficiently in O(log N).
 */
function simulateIncomingNotifications(existingTopN, queue, topN) {
  logger.info("Simulating 3 incoming real-time notifications...");

  const incoming = [
    { ID: "new-001", Type: "Placement", Message: "Google SWE Internship — Apply Now!", Timestamp: new Date().toISOString() },
    { ID: "new-002", Type: "Event",     Message: "Cultural Fest Next Week",             Timestamp: new Date(Date.now() - 1000 * 60).toISOString() },
    { ID: "new-003", Type: "Result",    Message: "Semester 6 Results Published",        Timestamp: new Date(Date.now() - 1000 * 120).toISOString() },
  ];

  console.log("\n\n  📡  SIMULATING REAL-TIME INCOMING NOTIFICATIONS...\n");

  for (const notif of incoming) {
    const score = computeScore(notif);
    const scored = { ...notif, score: parseFloat(score.toFixed(6)) };
    queue.insert(scored);
    logger.info(`New notification inserted into priority queue`, {
      id: notif.ID,
      type: notif.Type,
      score: scored.score,
    });
    console.log(`  ➕ Inserted: [${notif.Type}] "${notif.Message}" — score: ${scored.score.toFixed(4)}`);
  }

  const updatedTop = queue.getTopN();
  console.log(`\n  ✅ Top ${topN} after new arrivals:\n`);
  updatedTop.forEach((n, idx) => {
    const typeEmoji = { Placement: "💼", Result: "📝", Event: "🎉" }[n.Type] || "📬";
    console.log(`  #${idx + 1} ${typeEmoji} [${n.Type}] ${n.Message} (score: ${n.score.toFixed(4)})`);
  });

  logPriorityComputation(queue.size() + incoming.length, updatedTop.length, topN);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const topN = parseInt(process.argv[2]) || DEFAULT_TOP_N;

  logger.info("Priority Inbox Engine started", { topN, apiBase: API_BASE_URL });
  console.log("\n  🚀  Affordmed Priority Inbox — Stage 6\n");

  // Fetch notifications from the API
  const notifications = await fetchAllNotifications();

  if (notifications.length === 0) {
    logger.warn("No notifications fetched. Using demo data for testing.");

    // Demo data for testing when API is unavailable
    const demo = [
      { ID: "demo-001", Type: "Placement", Message: "TCS NQT Drive on June 25",        Timestamp: "2026-04-22 17:51:30" },
      { ID: "demo-002", Type: "Result",    Message: "Mid-Sem Results Published",        Timestamp: "2026-04-22 17:51:18" },
      { ID: "demo-003", Type: "Event",     Message: "Farewell Party for Final Year",    Timestamp: "2026-04-22 17:51:06" },
      { ID: "demo-004", Type: "Placement", Message: "Infosys InfyTQ Hiring",            Timestamp: "2026-04-22 17:50:54" },
      { ID: "demo-005", Type: "Result",    Message: "Project Review Marks Released",    Timestamp: "2026-04-22 17:50:42" },
      { ID: "demo-006", Type: "Result",    Message: "External Exam Results Out",        Timestamp: "2026-04-22 17:50:30" },
      { ID: "demo-007", Type: "Result",    Message: "Project Review Final",             Timestamp: "2026-04-22 17:50:18" },
      { ID: "demo-008", Type: "Event",     Message: "Tech-Fest Registration Open",      Timestamp: "2026-04-22 17:50:06" },
      { ID: "demo-009", Type: "Result",    Message: "Project Review Scores",            Timestamp: "2026-04-22 17:49:54" },
      { ID: "demo-010", Type: "Placement", Message: "Advanced Micro Devices Inc. hiring",Timestamp: "2026-04-22 17:49:42"},
      { ID: "demo-011", Type: "Event",     Message: "Annual Sports Day",               Timestamp: "2026-04-21 10:00:00" },
      { ID: "demo-012", Type: "Result",    Message: "Lab Exam Results",                 Timestamp: "2026-04-20 09:00:00" },
    ];

    notifications.push(...demo);
  }

  // Build bounded priority queue
  const queue = new BoundedPriorityQueue(topN);
  for (const notif of notifications) {
    const score = computeScore(notif);
    queue.insert({ ...notif, score: parseFloat(score.toFixed(6)) });
  }

  // Get top N
  const topNotifications = queue.getTopN();

  // Display results
  printPriorityInbox(topNotifications, topN);

  // Simulate real-time updates
  simulateIncomingNotifications(topNotifications, queue, topN);

  logger.info("Priority Inbox computation complete", {
    topN,
    totalFetched: notifications.length,
    returned: topNotifications.length,
  });

  console.log("\n  ✅  Done! Check logs/app.log for full structured logs.\n");
}

main().catch((err) => {
  logger.error("Unhandled error in Priority Inbox", { error: err.message, stack: err.stack });
  process.exit(1);
});
