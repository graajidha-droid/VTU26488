const { logger } = require("./logger");

/**
 * Centralized Error Handling Middleware.
 * Catches all unhandled exceptions and returns standardized JSON responses.
 */
function errorHandler(err, req, res, next) {
  logger.error("Unhandled Exception Caught:", {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
  });

  const statusCode = err.statusCode || 500;
  const errorCode = err.code || "INTERNAL_SERVER_ERROR";
  const errorMessage = err.message || "An unexpected error occurred on the server.";

  return res.status(statusCode).json({
    success: false,
    error: {
      code: errorCode,
      message: errorMessage,
      details: process.env.NODE_ENV === "development" ? err.stack : undefined,
    },
  });
}

module.exports = errorHandler;
