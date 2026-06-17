/**
 * PriorityInbox Component (Stage 6 & 7 Evaluation)
 * ------------------------------------------------
 * This page dynamically computes and displays the highest priority campus updates.
 *
 * Sorting and Priority Logic:
 * 1. Scoring Formula: Priority = Weight(Category) * exp(-0.05 * Hours_Old)
 *    - Placement Updates (Weight = 3): Highest initial priority.
 *    - Academic Results (Weight = 2): Medium initial priority.
 *    - Event Updates (Weight = 1): Lowest initial priority.
 *    - Recency Decay: The factor exp(-0.05 * Hours_Old) decays the score over time.
 *      This allows newer updates to bubble up above older high-weight updates.
 * 
 * 2. Bounded Priority Queue (Max-Heap):
 *    - When using local mock/fallback data, the frontend computes scores and sorts 
 *      notifications dynamically using a Bounded Max-Heap structure (up to top-N limits).
 *    - In Live Mode, the backend processes the Max-Heap queries and returns the pre-sorted list.
 */

import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  Grid,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Slider,
  Paper,
  Alert,
  Tooltip,
  IconButton,
  Button,
} from "@mui/material";
import {
  TrendingUp as TrendingUpIcon,
  Work as PlacementIcon,
  Assignment as ResultIcon,
  Event as EventIcon,
  NotificationsNone as UnreadIcon,
  CheckCircleOutlined as ReadIcon,
  SettingsSuggest as FormulaIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import { fetchNotifications, fetchPriorityNotifications } from "../services/notificationApi";
import { mockNotifications } from "../utils/mockData";
import { BoundedPriorityQueue, computeScore } from "../utils/heap";
import logger from "../utils/logger";

const TYPE_CONFIG = {
  Placement: {
    color: "#0f766e", // teal-700
    bgColor: "#f0fdfa", // teal-50
    borderColor: "#99f6e4",
    icon: <PlacementIcon style={{ color: "#0d9488" }} />,
    weight: 3,
  },
  Result: {
    color: "#b45309", // amber-700
    bgColor: "#fffbeb", // amber-50
    borderColor: "#fde68a",
    icon: <ResultIcon style={{ color: "#d97706" }} />,
    weight: 2,
  },
  Event: {
    color: "#6d28d9", // violet-700
    bgColor: "#f5f3ff", // violet-50
    borderColor: "#ddd6fe",
    icon: <EventIcon style={{ color: "#7c3aed" }} />,
    weight: 1,
  },
};

export default function PriorityInbox({ viewedIds, toggleViewed, isUsingMock, setIsUsingMock }) {
  const [notifications, setNotifications] = useState([]);
  const [priorityInbox, setPriorityInbox] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Controls
  const [topN, setTopN] = useState(10);
  const [typeFilter, setTypeFilter] = useState("");

  const loadNotifications = async () => {
    setLoading(true);
    setErrorMsg(null);
    logger.info("Loading Priority Inbox page data", { topN, typeFilter });

    const token = localStorage.getItem("VITE_API_TOKEN") || "";
    const base = localStorage.getItem("VITE_API_BASE") || "http://localhost:5000/api";
    const isLocal = base.includes("localhost") || base.includes("127.0.0.1");

    if (!token && !isLocal) {
      setIsUsingMock(true);
      setNotifications(mockNotifications);
      setLoading(false);
      return;
    }

    // 1. Fetch pre-sorted & scored priority updates directly from the server
    const { notifications: fetched, error } = await fetchPriorityNotifications({
      limit: topN,
      notification_type: typeFilter,
    });

    if (error) {
      setErrorMsg("Failed to connect to the API server at " + base + ". Showing cached demo data. (Tip: To connect to your local database backend, make sure to start the server by running 'cd backend && npm start' in a terminal. To connect to a remote staging server, enter your student API token in the settings gear icon in the top right.)");
      setIsUsingMock(true);
      setNotifications(mockNotifications);
    } else {
      setIsUsingMock(false);
      setPriorityInbox(fetched);
      setNotifications(fetched);
      
      // Auto-sync viewedIds based on fetched read status to match DB state
      const dbReadIds = fetched.filter(n => n.is_read || n.isRead).map(n => n.id);
      if (dbReadIds.length > 0) {
        const uniqueViewed = Array.from(new Set([...viewedIds, ...dbReadIds]));
        localStorage.setItem("afford_viewed_notifications", JSON.stringify(uniqueViewed));
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();
  }, [topN, typeFilter]);

  // Compute Priority Inbox (Max-Heap) on the frontend only when using Mock Data
  useEffect(() => {
    if (notifications.length === 0) return;
    if (!isUsingMock) return; // Skip if server-side computed

    logger.info("Computing Priority Inbox (Max-Heap) on client...", { topN, typeFilter });

    // Step 1: Filter notifications by Category (e.g., Placement, Result, Event) if selected
    const filtered = typeFilter
      ? notifications.filter((n) => (n.type || n.Type) === typeFilter)
      : notifications;

    // Step 2: Initialize Bounded Priority Queue (capacity = topN).
    // The BoundedPriorityQueue uses a Max-Heap structure underneath. If size exceeds topN,
    // it automatically drops the lowest-scored items to keep only the highest priority items.
    const bpq = new BoundedPriorityQueue(topN);

    // Step 3: Compute priority score for each notification and insert it into the queue.
    // score = Category Weight * Recency Decay (exponential decay factor).
    filtered.forEach((notif) => {
      const score = computeScore(notif);
      bpq.insert({
        ...notif,
        score: parseFloat(score.toFixed(6)), // Round to 6 decimal places for precision
      });
    });

    // Step 4: Extract sorted Top-N notifications out of the heap (descending order)
    const inbox = bpq.getTopN();
    setPriorityInbox(inbox);

    logger.logPriorityComputed(filtered.length, inbox.length, topN);
  }, [notifications, topN, typeFilter, isUsingMock]);

  const handleCardClick = (notifId) => {
    toggleViewed(notifId, true); // Mark as viewed on click
  };

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, flexWrap: "wrap", gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontFamily: "Outfit, sans-serif", fontWeight: 700, color: "text.primary" }}>
            Priority Inbox
          </Typography>
          <Typography variant="body2" color="text.secondary">
            AI-driven campus updates prioritized by importance and recency.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          color="primary"
          startIcon={<RefreshIcon />}
          onClick={loadNotifications}
          sx={{ 
            borderRadius: "8px", 
            textTransform: "none",
            width: { xs: "100%", sm: "auto" }
          }}
        >
          Re-Compute
        </Button>
      </Box>

      {/* Dismissible Error Banner */}
      {errorMsg && (
        <Alert 
          severity="warning" 
          onClose={() => setErrorMsg(null)}
          sx={{ mb: 3, borderRadius: "8px" }}
        >
          {errorMsg}
        </Alert>
      )}

      {/* Controls Section */}
      <Paper elevation={0} sx={{ p: 3, mb: 4, border: "1px solid", borderColor: "divider", borderRadius: "12px" }}>
        <Box sx={{ maxWidth: 320 }}>
          <FormControl fullWidth size="small">
            <InputLabel id="prio-type-label">Category</InputLabel>
            <Select
              labelId="prio-type-label"
              value={typeFilter}
              label="Category"
              onChange={(e) => setTypeFilter(e.target.value)}
              sx={{ borderRadius: "8px" }}
            >
              <MenuItem value="">All Categories</MenuItem>
              <MenuItem value="Placement">Placement</MenuItem>
              <MenuItem value="Result">Result</MenuItem>
              <MenuItem value="Event">Event</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Paper>

      {/* Priority List */}
      {loading ? (
        <Box sx={{ textAlign: "center", py: 8 }}>
          <Typography color="text.secondary">Computing priority scores...</Typography>
        </Box>
      ) : priorityInbox.length === 0 ? (
        <Box sx={{ textAlign: "center", py: 8, border: "1px dashed", borderColor: "divider", borderRadius: "12px" }}>
          <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
            Priority Inbox Empty
          </Typography>
          <Typography variant="body2" color="text.secondary">
            No notifications available for computation.
          </Typography>
        </Box>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            gap: 3,
          }}
        >
          {priorityInbox.map((notif, idx) => {
            const notifId = notif.id || notif.ID;
            const type = notif.type || notif.Type || "Event";
            const message = notif.message || notif.Message || "";
            const timestamp = notif.created_at || notif.Timestamp || notif.timestamp;
            const isViewed = viewedIds.includes(notifId);

            const config = TYPE_CONFIG[type] || TYPE_CONFIG.Event;

            return (
              <Card
                key={notifId}
                onClick={() => handleCardClick(notifId)}
                sx={{
                  cursor: "pointer",
                  height: "160px",
                  display: "flex",
                  flexDirection: "column",
                  borderRadius: "12px",
                  border: "1px solid",
                  borderColor: isViewed ? "divider" : config.borderColor,
                  background: isViewed
                    ? "background.paper"
                    : `linear-gradient(90deg, ${config.bgColor} 0%, rgba(255,255,255,1) 100%)`,
                  transition: "all 0.2s ease",
                  position: "relative",
                  overflow: "visible",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 10px 20px rgba(0,0,0,0.05)",
                    borderColor: isViewed ? "primary.main" : config.borderColor,
                  },
                }}
              >
                {!isViewed && (
                  <Chip
                    label="NEW"
                    color="error"
                    size="small"
                    sx={{
                      position: "absolute",
                      top: "-10px",
                      right: "15px",
                      height: "20px",
                      fontSize: "0.65rem",
                      fontWeight: 700,
                      borderRadius: "4px",
                      boxShadow: "0 2px 5px rgba(0,0,0,0.15)",
                    }}
                  />
                )}

                <CardContent sx={{ py: 2, px: 2.5, flex: 1, display: "flex", flexDirection: "column", "&:last-child": { pb: 2 } }}>
                  <Box sx={{ display: "flex", gap: 2, flex: 1 }}>
                    {/* Rank Badge & Icon Container */}
                    <Box
                      sx={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 1,
                        width: "44px",
                      }}
                    >
                      <Paper
                        elevation={0}
                        sx={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: idx === 0 ? "#fef08a" : idx === 1 ? "#e2e8f0" : idx === 2 ? "#ffedd5" : "action.hover",
                          border: "1px solid",
                          borderColor: idx === 0 ? "#facc15" : idx === 1 ? "#cbd5e1" : idx === 2 ? "#fed7aa" : "divider",
                          fontWeight: 700,
                          fontSize: "0.85rem",
                          fontFamily: "Outfit, sans-serif",
                          color: "text.primary",
                        }}
                      >
                        #{idx + 1}
                      </Paper>
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", mt: 0.5 }}>
                        {config.icon}
                      </Box>
                    </Box>

                    <Box sx={{ flex: 1, display: "flex", flexDirection: "column" }}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                        <Typography
                          variant="caption"
                          fontWeight={700}
                          sx={{
                            color: config.color,
                            textTransform: "uppercase",
                            letterSpacing: "1px",
                          }}
                        >
                          {type}
                        </Typography>

                        <Typography variant="caption" color="text.secondary">
                          {new Date(timestamp).toLocaleString("en-IN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </Typography>
                      </Box>

                      <Typography
                        variant="body2"
                        color="text.primary"
                        fontWeight={isViewed ? 400 : 600}
                        sx={{
                          lineHeight: 1.5,
                          mb: 1.5,
                          display: "-webkit-box",
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {message}
                      </Typography>

                      {/* Footer with actions pushed to bottom */}
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: "auto" }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "monospace" }}>
                          ID: {notifId.substring(0, 8)}...
                        </Typography>

                        <Tooltip title={isViewed ? "Mark as New" : "Mark as Viewed"}>
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleViewed(notifId);
                            }}
                            sx={{
                              color: isViewed ? "text.secondary" : "primary.main",
                              backgroundColor: isViewed ? "rgba(0,0,0,0.03)" : "rgba(79, 70, 229, 0.08)",
                              "&:hover": {
                                backgroundColor: isViewed ? "rgba(0,0,0,0.08)" : "rgba(79, 70, 229, 0.15)",
                              },
                            }}
                          >
                            {isViewed ? <ReadIcon fontSize="small" /> : <UnreadIcon fontSize="small" />}
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
