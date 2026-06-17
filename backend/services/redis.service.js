const { redisClient } = require("../config/redis");

const CACHE_TTL = 300; // 5 minutes TTL for hot queries

/**
 * Generate a unique cache key based on query filters.
 */
function getCacheKey(studentId, page, limit, category, isRead) {
  return `student:notifications:${studentId}:p_${page}:l_${limit}:c_${category || "all"}:r_${isRead !== undefined ? isRead : "all"}`;
}

/**
 * Cache-Aside Get: Check if query result is cached.
 */
async function getCachedNotifications(studentId, page, limit, category, isRead) {
  try {
    const key = getCacheKey(studentId, page, limit, category, isRead);
    const cached = await redisClient.get(key);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch (err) {
    console.error("Cache Read Error:", err);
  }
  return null;
}

/**
 * Cache-Aside Set: Save query result to cache with a TTL.
 */
async function cacheNotifications(studentId, page, limit, category, isRead, data) {
  try {
    const key = getCacheKey(studentId, page, limit, category, isRead);
    await redisClient.set(key, JSON.stringify(data), "EX", CACHE_TTL);
  } catch (err) {
    console.error("Cache Write Error:", err);
  }
}

/**
 * Cache Invalidation Strategy:
 * When a notification is created, updated, or marked as read for a student,
 * we must delete all cached queries for that student to maintain data consistency.
 */
async function invalidateStudentCache(studentId) {
  try {
    const pattern = `student:notifications:${studentId}:*`;
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      for (const key of keys) {
        await redisClient.del(key);
      }
      console.log(`Cache: Invalidated ${keys.length} keys for student ${studentId}`);
    }
  } catch (err) {
    console.error("Cache Invalidation Error:", err);
  }
}

module.exports = {
  getCachedNotifications,
  cacheNotifications,
  invalidateStudentCache,
};
