const express = require("express");
const router = express.Router();
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getPriorityNotifications,
  createBulkNotifications,
} = require("../controllers/notification.controller");

// Base: /api/notifications

router.get("/", getNotifications);
router.get("/priority", getPriorityNotifications);
router.patch("/read-all", markAllAsRead);
router.patch("/:id/read", markAsRead);
router.post("/bulk", createBulkNotifications);

module.exports = router;
