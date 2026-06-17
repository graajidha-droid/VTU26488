const { Notification } = require("../models");
const { getCachedNotifications, cacheNotifications, invalidateStudentCache } = require("../services/redis.service");
const { getQueue } = require("../config/queue");
const { BoundedPriorityQueue, computeScore } = require("../utils/heap");
const { Op } = require("sequelize");

/**
 * GET /api/notifications
 * Fetch paginated notifications with category & status filters.
 * Integrates Cache-Aside Redis Caching.
 */
async function getNotifications(req, res, next) {
  try {
    const studentId = req.query.student_id || "STU001"; // Fallback to default student
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 6;
    const category = req.query.notification_type || ""; // 'Placement', 'Result', 'Event'
    const readFilter = req.query.is_read; // 'true' or 'false'

    let isRead;
    if (readFilter === "true") isRead = true;
    if (readFilter === "false") isRead = false;

    // 1. Try to fetch from Redis Cache
    const cachedData = await getCachedNotifications(studentId, page, limit, category, isRead);
    if (cachedData) {
      console.log(`Cache HIT for student: ${studentId}`);
      return res.status(200).json({
        success: true,
        ...cachedData,
      });
    }

    console.log(`Cache MISS for student: ${studentId}. Querying Database...`);

    // 2. Database query configuration
    const whereClause = { student_id: studentId };
    if (category) {
      whereClause.type = category;
    }
    if (isRead !== undefined) {
      whereClause.is_read = isRead;
    }

    const offset = (page - 1) * limit;

    const { rows: notifications, count: total } = await Notification.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [["timestamp", "DESC"]],
    });

    const totalPages = Math.ceil(total / limit);

    const responsePayload = {
      notifications,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };

    // 3. Save to Redis Cache
    await cacheNotifications(studentId, page, limit, category, isRead, responsePayload);

    return res.status(200).json({
      success: true,
      ...responsePayload,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/notifications/:id/read
 * Mark a single notification as read and invalidate cache.
 */
async function markAsRead(req, res, next) {
  try {
    const { id } = req.params;
    const studentId = req.body.student_id || "STU001";

    const notification = await Notification.findOne({
      where: { id, student_id: studentId },
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOTIFICATION_NOT_FOUND",
          message: "Notification with the given ID does not exist for this student.",
        },
      });
    }

    // Update
    notification.is_read = true;
    await notification.save();

    // Invalidate student-specific Redis cache
    await invalidateStudentCache(studentId);

    return res.status(200).json({
      success: true,
      data: {
        id: notification.id,
        is_read: notification.is_read,
        updated_at: notification.updated_at,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/notifications/read-all
 * Mark all notifications as read for a student.
 */
async function markAllAsRead(req, res, next) {
  try {
    const studentId = req.body.student_id || "STU001";

    const [updatedCount] = await Notification.update(
      { is_read: true },
      { where: { student_id: studentId, is_read: false } }
    );

    // Invalidate student-specific Redis cache
    await invalidateStudentCache(studentId);

    return res.status(200).json({
      success: true,
      data: {
        updated_count: updatedCount,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/notifications/priority
 * Calculate and return Top-N notifications using Max-Heap algorithm.
 */
async function getPriorityNotifications(req, res, next) {
  try {
    const studentId = req.query.student_id || "STU001";
    const limit = parseInt(req.query.limit, 10) || 10;
    const category = req.query.notification_type || "";

    // Query 100 most recent notifications to evaluate priority
    const whereClause = { student_id: studentId };
    if (category) {
      whereClause.type = category;
    }

    const recentNotifications = await Notification.findAll({
      where: whereClause,
      limit: 100,
      order: [["timestamp", "DESC"]],
    });

    // Initialize Bounded Priority Queue
    const bpq = new BoundedPriorityQueue(limit);

    // Score and insert
    recentNotifications.forEach((notif) => {
      const score = computeScore(notif);
      bpq.insert({
        id: notif.id,
        student_id: notif.student_id,
        type: notif.type,
        message: notif.message,
        timestamp: notif.timestamp,
        is_read: notif.is_read,
        score: parseFloat(score.toFixed(6)),
      });
    });

    const topNotifications = bpq.getTopN();

    return res.status(200).json({
      success: true,
      notifications: topNotifications,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/notifications/bulk
 * Enqueue bulk notifications asynchronously using workers (BullMQ/InMemoryQueue).
 */
async function createBulkNotifications(req, res, next) {
  try {
    const { type, message, student_ids } = req.body;

    if (!type || !message || !student_ids || !Array.isArray(student_ids)) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: type, message, student_ids (Array)",
      });
    }

    const queue = getQueue();

    // Push separate job for each student to allow independent email/push retries
    const promises = student_ids.map((studentId) => {
      const email = `${studentId.toLowerCase()}@vtu.edu`; // Mock student email pattern
      return queue.add("send-notification", {
        studentId,
        type,
        message,
        email,
      });
    });

    await Promise.all(promises);

    return res.status(202).json({
      success: true,
      message: `Bulk processing queued successfully for ${student_ids.length} students.`,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getPriorityNotifications,
  createBulkNotifications,
};
