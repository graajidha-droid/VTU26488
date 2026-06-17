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
  Pagination,
  TextField,
  InputAdornment,
  IconButton,
  Button,
  Alert,
  Tooltip,
  Paper,
} from "@mui/material";
import {
  Search as SearchIcon,
  Work as PlacementIcon,
  Assignment as ResultIcon,
  Event as EventIcon,
  NotificationsNone as UnreadIcon,
  CheckCircleOutlined as ReadIcon,
  Refresh as RefreshIcon,
  Check as CheckIcon,
} from "@mui/icons-material";
import { fetchNotifications } from "../services/notificationApi";
import { mockNotifications } from "../utils/mockData";
import logger from "../utils/logger";

const TYPE_CONFIG = {
  Placement: {
    color: "#0f766e", // teal-700
    bgColor: "#f0fdfa", // teal-50
    borderColor: "#99f6e4",
    icon: <PlacementIcon style={{ color: "#0d9488" }} />,
    emoji: "💼",
  },
  Result: {
    color: "#b45309", // amber-700
    bgColor: "#fffbeb", // amber-50
    borderColor: "#fde68a",
    icon: <ResultIcon style={{ color: "#d97706" }} />,
    emoji: "📝",
  },
  Event: {
    color: "#6d28d9", // violet-700
    bgColor: "#f5f3ff", // violet-50
    borderColor: "#ddd6fe",
    icon: <EventIcon style={{ color: "#7c3aed" }} />,
    emoji: "🎉",
  },
};

export default function AllNotifications({ viewedIds, toggleViewed, markAllAsViewed, isUsingMock, setIsUsingMock }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Filters and Pagination
  const [typeFilter, setTypeFilter] = useState("");
  const [readFilter, setReadFilter] = useState("all"); // all, new, viewed
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);
  const [totalPages, setTotalPages] = useState(1);

  const loadNotifications = async () => {
    setLoading(true);
    setErrorMsg(null);
    logger.info("Loading All Notifications page data", { page, limit, typeFilter, readFilter });

    const token = localStorage.getItem("VITE_API_TOKEN") || "";
    const base = localStorage.getItem("VITE_API_BASE") || "http://localhost:5000/api";
    const isLocal = base.includes("localhost") || base.includes("127.0.0.1");
    
    // Check if token is missing (skip mock fallback if it is a localhost API)
    if (!token && !isLocal) {
      setIsUsingMock(true);
      setNotifications(mockNotifications);
      setTotalPages(Math.ceil(mockNotifications.length / limit));
      setLoading(false);
      logger.warn("No API Token found, fell back to Mock Data");
      return;
    }

    // 1. If live mode, fetch with server-side pagination & category filter
    const isReadParam = readFilter === "all" ? undefined : (readFilter === "viewed");

    const { notifications: fetched, pagination, error } = await fetchNotifications({
      page,
      limit,
      notification_type: typeFilter,
      is_read: isReadParam,
    });

    if (error) {
      setErrorMsg("Failed to connect to the API server at " + base + ". Showing cached demo data. (Tip: To connect to your local database backend, make sure to start the server by running 'cd backend && npm start' in a terminal. To connect to a remote staging server, enter your student API token in the settings gear icon in the top right.)");
      setIsUsingMock(true);
      setNotifications(mockNotifications);
      setTotalPages(Math.ceil(mockNotifications.length / limit));
      logger.error("API Fetch Error, falling back to mock", { error });
    } else {
      setIsUsingMock(false);
      setNotifications(fetched);
      setTotalPages(pagination?.totalPages || 1);
      
      // Auto-sync viewedIds based on fetched read status to match DB state
      const dbReadIds = fetched.filter(n => n.is_read || n.isRead).map(n => n.id);
      if (dbReadIds.length > 0) {
        const uniqueViewed = Array.from(new Set([...viewedIds, ...dbReadIds]));
        localStorage.setItem("afford_viewed_notifications", JSON.stringify(uniqueViewed));
      }
      
      logger.info(`Successfully loaded ${fetched.length} live notifications`);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();
  }, [typeFilter, readFilter, page, limit]);

  // Apply frontend filters: Only when using Mock Data!
  const filteredNotifications = notifications.filter((notif) => {
    if (!isUsingMock) return true; // Already filtered on backend

    // 1. Search Query
    const msg = (notif.message || notif.Message || "").toLowerCase();
    const type = (notif.type || notif.Type || "").toLowerCase();
    const id = (notif.id || notif.ID || "").toLowerCase();
    const matchesSearch =
      msg.includes(searchQuery.toLowerCase()) ||
      type.includes(searchQuery.toLowerCase()) ||
      id.includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    // 2. Read/Viewed status
    const notifId = notif.id || notif.ID;
    const isViewed = viewedIds.includes(notifId);

    if (readFilter === "new") return !isViewed;
    if (readFilter === "viewed") return isViewed;

    return true;
  });

  // Handle local pagination of filtered notifications (only when in Mock mode)
  const paginatedNotifications = isUsingMock 
    ? filteredNotifications.slice((page - 1) * limit, page * limit)
    : notifications;

  const calculatedTotalPages = isUsingMock 
    ? Math.ceil(filteredNotifications.length / limit)
    : totalPages;

  useEffect(() => {
    if (page > calculatedTotalPages && calculatedTotalPages > 0) {
      setPage(calculatedTotalPages);
    }
  }, [filteredNotifications.length, calculatedTotalPages, page]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setPage(1);
  };

  const handleTypeChange = (e) => {
    setTypeFilter(e.target.value);
    setPage(1);
  };

  const handleReadChange = (e) => {
    setReadFilter(e.target.value);
    setPage(1);
  };

  const handleCardClick = (notifId) => {
    toggleViewed(notifId, true); // Mark as viewed on click
  };

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, flexWrap: "wrap", gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontFamily: "Outfit, sans-serif", fontWeight: 700, color: "text.primary" }}>
            All Notifications
          </Typography>
          <Typography variant="body2" color="text.secondary">
            View, filter, and track all placement, event, and academic result updates.
          </Typography>
        </Box>

        <Box 
          sx={{ 
            display: "flex",
            gap: 1.5,
            width: { xs: "100%", sm: "auto" },
            justifyContent: { xs: "space-between", sm: "flex-end" }
          }}
        >
          <Button
            variant="outlined"
            color="primary"
            startIcon={<RefreshIcon />}
            onClick={loadNotifications}
            sx={{ borderRadius: "8px", textTransform: "none", flexGrow: { xs: 1, sm: 0 } }}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            color="secondary"
            startIcon={<CheckIcon />}
            onClick={() => markAllAsViewed(notifications.map(n => n.id || n.ID))}
            sx={{ borderRadius: "8px", textTransform: "none", fontWeight: 600, flexGrow: { xs: 1, sm: 0 } }}
          >
            Mark All Viewed
          </Button>
        </Box>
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

      {/* Filters Section */}
      <Paper elevation={0} sx={{ p: 3, mb: 4, border: "1px solid", borderColor: "divider", borderRadius: "12px" }}>
        <Grid container spacing={2} alignItems="center">
          {/* Search bar */}
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search notifications..."
              value={searchQuery}
              onChange={handleSearchChange}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "8px",
                },
              }}
            />
          </Grid>

          {/* Type Filter */}
          <Grid item xs={6} md={3}>
            <FormControl fullWidth size="small" sx={{ minWidth: 160 }}>
              <InputLabel id="type-select-label">Category</InputLabel>
              <Select
                labelId="type-select-label"
                value={typeFilter}
                label="Category"
                onChange={handleTypeChange}
                sx={{ borderRadius: "8px" }}
              >
                <MenuItem value="">All Categories</MenuItem>
                <MenuItem value="Placement">Placement</MenuItem>
                <MenuItem value="Result">Result</MenuItem>
                <MenuItem value="Event">Event</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          {/* Read/Unread Filter */}
          <Grid item xs={6} md={3}>
            <FormControl fullWidth size="small" sx={{ minWidth: 140 }}>
              <InputLabel id="read-select-label">Status</InputLabel>
              <Select
                labelId="read-select-label"
                value={readFilter}
                label="Status"
                onChange={handleReadChange}
                sx={{ borderRadius: "8px" }}
              >
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="new">New</MenuItem>
                <MenuItem value="viewed">Viewed</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          {/* Items Per Page */}
          <Grid item xs={12} md={2}>
            <FormControl fullWidth size="small" sx={{ minWidth: 100 }}>
              <InputLabel id="limit-select-label">Show</InputLabel>
              <Select
                labelId="limit-select-label"
                value={limit}
                label="Show"
                onChange={(e) => { setLimit(e.target.value); setPage(1); }}
                sx={{ borderRadius: "8px" }}
              >
                <MenuItem value={6}>6 items</MenuItem>
                <MenuItem value={12}>12 items</MenuItem>
                <MenuItem value={24}>24 items</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {/* Notifications Grid */}
      {loading ? (
        <Box sx={{ textAlign: "center", py: 8 }}>
          <Typography color="text.secondary">Fetching notifications...</Typography>
        </Box>
      ) : paginatedNotifications.length === 0 ? (
        <Box sx={{ textAlign: "center", py: 8, border: "1px dashed", borderColor: "divider", borderRadius: "12px" }}>
          <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
            No Notifications Found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Try adjusting your search query or filters.
          </Typography>
        </Box>
      ) : (
        <Box>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 3
            }}
          >
            {paginatedNotifications.map((notif) => {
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
                    background: isViewed ? "background.paper" : config.bgColor,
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
                      {/* Icon Container */}
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: "44px",
                          height: "44px",
                          borderRadius: "10px",
                          backgroundColor: "rgba(255, 255, 255, 0.7)",
                          border: "1px solid rgba(0, 0, 0, 0.05)",
                          boxShadow: "0 2px 5px rgba(0,0,0,0.02)",
                        }}
                      >
                        {config.icon}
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

                        {/* Footer with action pushed to the bottom */}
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

          {/* Pagination Controls */}
          {calculatedTotalPages > 1 && (
            <Box sx={{ display: "flex", justifyContent: "center", mt: 5 }}>
              <Pagination
                count={calculatedTotalPages}
                page={page}
                onChange={(e, v) => setPage(v)}
                color="primary"
                size="medium"
                sx={{
                  "& .MuiPaginationItem-root": {
                    borderRadius: "8px",
                  },
                }}
              />
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
