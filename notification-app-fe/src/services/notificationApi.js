import axios from "axios";
import logger from "../utils/logger";

const API_BASE = "http://localhost:5000/api";
const API_TOKEN = import.meta.env.VITE_API_TOKEN || "your_secure_api_token_here";

const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    Authorization: `Bearer ${API_TOKEN}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

// Request interceptor — log every outgoing call
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("VITE_API_TOKEN") || import.meta.env.VITE_API_TOKEN || API_TOKEN;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const base = localStorage.getItem("VITE_API_BASE") || API_BASE;
    config.baseURL = base;

    logger.info("API Request", {
      method: config.method?.toUpperCase(),
      url: config.url,
      params: config.params,
    });
    return config;
  },
  (error) => {
    logger.error("API Request Setup Error", { error: error.message });
    return Promise.reject(error);
  }
);

// Response interceptor — log responses and errors
apiClient.interceptors.response.use(
  (response) => {
    logger.info("API Response", {
      status: response.status,
      url: response.config.url,
      dataLength: response.data?.notifications?.length ?? response.data?.data?.notifications?.length ?? "N/A",
    });
    return response;
  },
  (error) => {
    logger.error("API Response Error", {
      status: error.response?.status,
      url: error.config?.url,
      message: error.message,
    });
    return Promise.reject(error);
  }
);

/**
 * Fetch notifications from the API.
 * @param {Object} params - { page, limit, notification_type }
 */
export async function fetchNotifications({ page = 1, limit = 20, notification_type = "", is_read = undefined } = {}) {
  const params = { page, limit };
  if (notification_type) params.notification_type = notification_type;
  if (is_read !== undefined) params.is_read = is_read;

  try {
    const response = await apiClient.get("/notifications", { params });
    const notifications = response.data?.notifications || [];
    const pagination = response.data?.pagination || null;
    logger.logNotificationEvent("fetch", { count: notifications.length, params });
    return { notifications, pagination, error: null };
  } catch (error) {
    logger.logApiCall("/notifications", params, "error", error);
    return { notifications: [], pagination: null, error: error.message };
  }
}

/**
 * Fetch priority notifications from backend priority inbox.
 */
export async function fetchPriorityNotifications({ limit = 10, notification_type = "", studentId = "STU001" } = {}) {
  const params = { limit, student_id: studentId };
  if (notification_type) params.notification_type = notification_type;

  try {
    const response = await apiClient.get("/notifications/priority", { params });
    const notifications = response.data?.notifications || [];
    logger.info("Priority inbox fetch success", { count: notifications.length });
    return { notifications, error: null };
  } catch (error) {
    logger.error("Failed to fetch priority inbox", { error: error.message });
    return { notifications: [], error: error.message };
  }
}

/**
 * Mark a single notification as read on the backend database.
 */
export async function markNotificationAsRead(id, studentId = "STU001") {
  try {
    const response = await apiClient.patch(`/notifications/${id}/read`, { student_id: studentId });
    logger.info("Marked notification as read", { id });
    return { success: true, data: response.data?.data, error: null };
  } catch (error) {
    logger.error("Failed to mark notification as read", { id, error: error.message });
    return { success: false, error: error.message };
  }
}

/**
 * Mark all notifications as read on the backend database.
 */
export async function markAllNotificationsAsRead(studentId = "STU001") {
  try {
    const response = await apiClient.patch("/notifications/read-all", { student_id: studentId });
    logger.info("Marked all notifications as read on server", { studentId });
    return { success: true, data: response.data?.data, error: null };
  } catch (error) {
    logger.error("Failed to mark all notifications as read on server", { studentId, error: error.message });
    return { success: false, error: error.message };
  }
}

/**
 * Fetch ALL notifications (auto-paginate fallback).
 */
export async function fetchAllNotifications(notification_type = "") {
  logger.info("Fetching all notifications with auto-pagination", { notification_type });
  let all = [];
  let page = 1;
  const limit = 100;

  while (true) {
    const { notifications, error } = await fetchNotifications({
      page,
      limit,
      notification_type,
    });

    if (error) {
      logger.error("Auto-pagination stopped due to error", { page, error });
      break;
    }

    if (!notifications || notifications.length === 0) break;
    all = all.concat(notifications);
    if (notifications.length < limit) break;
    page++;
  }

  logger.info("All notifications fetched", { total: all.length });
  return all;
}
