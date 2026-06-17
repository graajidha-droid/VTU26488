/**
 * Logging Middleware - Affordmed Campus Notification Platform
 * Uses Winston for structured, leveled logging.
 * console.log / console.error are NOT used anywhere in this codebase.
 */

const { createLogger, format, transports } = require("winston");
const { combine, timestamp, printf, colorize, errors } = format;
const path = require("path");
const fs = require("fs");

// Ensure logs directory exists
const logsDir = path.join(__dirname, "../logs");
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Custom log format
const logFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  let log = `[${timestamp}] [${level.toUpperCase()}]: ${stack || message}`;
  if (Object.keys(meta).length) {
    log += ` | meta: ${JSON.stringify(meta)}`;
  }
  return log;
});

// Create the Winston logger
const logger = createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: combine(
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    errors({ stack: true }),
    logFormat
  ),
  transports: [
    // Console transport (colorized for dev)
    new transports.Console({
      format: combine(
        colorize({ all: true }),
        timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
        errors({ stack: true }),
        logFormat
      ),
    }),
    // File transport - all logs
    new transports.File({
      filename: path.join(logsDir, "app.log"),
      maxsize: 5 * 1024 * 1024, // 5MB
      maxFiles: 5,
    }),
    // File transport - errors only
    new transports.File({
      filename: path.join(logsDir, "error.log"),
      level: "error",
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
    }),
  ],
  exitOnError: false,
});

/**
 * Express HTTP request logging middleware
 * Logs method, URL, status code, and response time on every request.
 */
const requestLogger = (req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.get("User-Agent"),
    };

    if (res.statusCode >= 500) {
      logger.error("HTTP Request", logData);
    } else if (res.statusCode >= 400) {
      logger.warn("HTTP Request", logData);
    } else {
      logger.info("HTTP Request", logData);
    }
  });

  next();
};

/**
 * Log an API call to the external Notification API
 */
const logApiCall = (endpoint, params = {}, status = "success", error = null) => {
  const meta = { endpoint, params, status };
  if (error) {
    logger.error("External API Call Failed", { ...meta, error: error.message || error });
  } else {
    logger.info("External API Call", meta);
  }
};

/**
 * Log notification events (fetch, read, priority compute, etc.)
 */
const logNotificationEvent = (event, data = {}) => {
  logger.info(`Notification Event: ${event}`, data);
};

/**
 * Log priority inbox computation
 */
const logPriorityComputation = (inputCount, outputCount, topN) => {
  logger.info("Priority Inbox Computed", {
    inputNotifications: inputCount,
    outputNotifications: outputCount,
    topN,
  });
};

module.exports = {
  logger,
  requestLogger,
  logApiCall,
  logNotificationEvent,
  logPriorityComputation,
};
