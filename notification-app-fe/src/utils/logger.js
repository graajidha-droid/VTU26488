/**
 * Frontend Logger Utility
 * Wraps console output into structured log entries stored in localStorage.
 * console.log / console.error are NOT used directly in application code.
 */

const LOG_KEY = "afford_app_logs";
const MAX_LOGS = 500;

const LOG_LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };
const CURRENT_LEVEL = LOG_LEVELS.INFO;

function getTimestamp() {
  return new Date().toISOString();
}

function persistLog(entry) {
  try {
    const existing = JSON.parse(localStorage.getItem(LOG_KEY) || "[]");
    existing.push(entry);
    if (existing.length > MAX_LOGS) existing.splice(0, existing.length - MAX_LOGS);
    localStorage.setItem(LOG_KEY, JSON.stringify(existing));
  } catch (_) {}
}

function createLogEntry(level, message, meta = {}) {
  return {
    timestamp: getTimestamp(),
    level,
    message,
    meta,
    userAgent: navigator.userAgent,
    url: window.location.href,
  };
}

const logger = {
  debug(message, meta = {}) {
    if (CURRENT_LEVEL > LOG_LEVELS.DEBUG) return;
    const entry = createLogEntry("DEBUG", message, meta);
    persistLog(entry);
  },

  info(message, meta = {}) {
    if (CURRENT_LEVEL > LOG_LEVELS.INFO) return;
    const entry = createLogEntry("INFO", message, meta);
    persistLog(entry);
  },

  warn(message, meta = {}) {
    if (CURRENT_LEVEL > LOG_LEVELS.WARN) return;
    const entry = createLogEntry("WARN", message, meta);
    persistLog(entry);
    console.warn(`[WARN] ${message}`, meta); // Warn level shown to dev
  },

  error(message, meta = {}) {
    const entry = createLogEntry("ERROR", message, meta);
    persistLog(entry);
    console.error(`[ERROR] ${message}`, meta);
  },

  logApiCall(endpoint, params, status, error = null) {
    const meta = { endpoint, params, status };
    if (error) {
      this.error("API Call Failed", { ...meta, error: error?.message || String(error) });
    } else {
      this.info("API Call", meta);
    }
  },

  logNotificationEvent(event, data = {}) {
    this.info(`Notification Event: ${event}`, data);
  },

  logPriorityComputed(inputCount, outputCount, topN) {
    this.info("Priority Inbox Computed", { inputCount, outputCount, topN });
  },

  getLogs() {
    try {
      return JSON.parse(localStorage.getItem(LOG_KEY) || "[]");
    } catch (_) {
      return [];
    }
  },

  clearLogs() {
    localStorage.removeItem(LOG_KEY);
  },
};

export default logger;
