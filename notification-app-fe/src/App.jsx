import React, { useState, useEffect } from "react";
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  Box,
  AppBar,
  Toolbar,
  Typography,
  Tabs,
  Tab,
  Badge,
  IconButton,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  Container,
  Paper,
} from "@mui/material";
import {
  Settings as SettingsIcon,
  Notifications as NotificationsIcon,
  TrendingUp as TrendingUpIcon,
} from "@mui/icons-material";

import AllNotifications from "./pages/AllNotifications";
import PriorityInbox from "./pages/PriorityInbox";
import logger from "./utils/logger";

// ─── Custom Light Theme ───────────────────────────────────────────────────────
const lightTheme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#4f46e5", // Indigo
      light: "#6366f1",
      dark: "#3730a3",
    },
    secondary: {
      main: "#0d9488", // Teal
      light: "#14b8a6",
      dark: "#115e59",
    },
    background: {
      default: "#f8fafc", // Cool slate-50 background
      paper: "#ffffff",   // White card/panel background
    },
    text: {
      primary: "#0f172a", // Slate-900
      secondary: "#475569", // Slate-600
    },
    divider: "rgba(0, 0, 0, 0.08)",
  },
  typography: {
    fontFamily: `"Outfit", "Inter", "Roboto", "Helvetica", "Arial", sans-serif`,
    h4: {
      fontFamily: "Outfit, sans-serif",
      fontWeight: 700,
    },
    h5: {
      fontFamily: "Outfit, sans-serif",
      fontWeight: 600,
    },
    h6: {
      fontFamily: "Outfit, sans-serif",
      fontWeight: 600,
    },
    subtitle1: {
      fontFamily: "Outfit, sans-serif",
      fontWeight: 500,
    },
    button: {
      textTransform: "none",
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: "8px",
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: "#ffffff",
          backgroundImage: "none",
          boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05)",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundColor: "#ffffff",
          backgroundImage: "none",
        },
      },
    },
  },
});

export default function App() {
  const [activeTab, setActiveTab] = useState(0);
  const [viewedIds, setViewedIds] = useState([]);
  const [isUsingMock, setIsUsingMock] = useState(true);

  // Settings state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [apiToken, setApiToken] = useState("");
  const [apiBase, setApiBase] = useState("");

  // Initialize and load viewed notification IDs from localStorage
  useEffect(() => {
    logger.info("Initializing Campus Notification Platform App");
    const storedViewed = localStorage.getItem("afford_viewed_notifications");
    if (storedViewed) {
      try {
        setViewedIds(JSON.parse(storedViewed));
      } catch (_) {
        setViewedIds([]);
      }
    }

    // Load Settings
    setApiToken(localStorage.getItem("VITE_API_TOKEN") || "");
    setApiBase(localStorage.getItem("VITE_API_BASE") || "http://localhost:5000/api");
  }, []);

  // Sync viewed IDs to localStorage
  const saveViewedIds = (newIds) => {
    setViewedIds(newIds);
    localStorage.setItem("afford_viewed_notifications", JSON.stringify(newIds));
  };

  // Toggle single viewed ID or force viewed = true
  const toggleViewed = (id, forceTrue = false) => {
    if (viewedIds.includes(id)) {
      if (forceTrue) return;
      const updated = viewedIds.filter((item) => item !== id);
      saveViewedIds(updated);
      logger.logNotificationEvent("mark_unread", { id });
    } else {
      const updated = [...viewedIds, id];
      saveViewedIds(updated);
      logger.logNotificationEvent("mark_read", { id });
    }
  };

  // Mark all fetched IDs as viewed
  const markAllAsViewed = (ids) => {
    const uniqueIds = Array.from(new Set([...viewedIds, ...ids]));
    saveViewedIds(uniqueIds);
    logger.logNotificationEvent("mark_all_read", { count: ids.length });
  };

  // Handle Settings Save
  const handleSaveSettings = () => {
    localStorage.setItem("VITE_API_TOKEN", apiToken.trim());
    localStorage.setItem("VITE_API_BASE", apiBase.trim());
    setIsSettingsOpen(false);
    logger.info("Updated API settings", { apiBase });
    // Reload page to trigger fresh service fetches
    window.location.reload();
  };

  // Console logs display has been removed for a cleaner production presentation

  return (
    <ThemeProvider theme={lightTheme}>
      <CssBaseline />
      <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        
        {/* Navigation Bar */}
        <AppBar position="sticky" elevation={0} sx={{ borderBottom: "1px solid", borderColor: "divider", backgroundColor: "background.paper", color: "text.primary" }}>
          <Container maxWidth="lg">
            <Toolbar sx={{ justifyContent: "space-between", px: "0 !important" }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <Box
                  sx={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "8px",
                    backgroundColor: "primary.main",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                  }}
                >
                  <NotificationsIcon />
                </Box>
                <Typography variant="h6" sx={{ fontFamily: "Outfit, sans-serif", fontWeight: 800, letterSpacing: "-0.5px" }}>
                  AFFORDMED CAMPUS
                </Typography>
              </Box>

              {/* Navigation Tabs */}
              <Tabs
                value={activeTab}
                onChange={(e, val) => setActiveTab(val)}
                textColor="primary"
                indicatorColor="primary"
                sx={{
                  display: { xs: "none", sm: "flex" },
                  "& .MuiTab-root": {
                    fontFamily: "Outfit, sans-serif",
                    fontWeight: 600,
                    fontSize: "0.95rem",
                    minWidth: "120px",
                  },
                }}
              >
                <Tab label="All Updates" />
                <Tab label="Priority Inbox" />
              </Tabs>

              {/* Action Buttons */}
              <Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
                {/* Connection Status Badge */}
                <Chip
                  icon={
                    <Box
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        backgroundColor: isUsingMock ? "#f59e0b" : "#10b981",
                        ml: 1,
                        animation: isUsingMock ? "none" : "pulse 2s infinite ease-in-out",
                        "@keyframes pulse": {
                          "0%": { transform: "scale(0.95)", boxShadow: "0 0 0 0 rgba(16, 185, 129, 0.7)" },
                          "70%": { transform: "scale(1)", boxShadow: "0 0 0 6px rgba(16, 185, 129, 0)" },
                          "100%": { transform: "scale(0.95)", boxShadow: "0 0 0 0 rgba(16, 185, 129, 0)" },
                        }
                      }}
                    />
                  }
                  label={isUsingMock ? "Demo Mode" : "Live Connection"}
                  variant="outlined"
                  size="small"
                  sx={{
                    fontWeight: 600,
                    fontFamily: "Outfit, sans-serif",
                    borderColor: isUsingMock ? "#fef3c7" : "#d1fae5",
                    backgroundColor: isUsingMock ? "#fffbeb" : "#ecfdf5",
                    color: isUsingMock ? "#d97706" : "#059669",
                    mr: 0.5,
                    "& .MuiChip-icon": { ml: "4px", mr: "-4px" }
                  }}
                />

                {/* Settings */}
                <IconButton color="inherit" onClick={() => setIsSettingsOpen(true)} title="API Settings">
                  <SettingsIcon />
                </IconButton>
              </Box>
            </Toolbar>
          </Container>
        </AppBar>

        {/* Mobile Navigation Tabs */}
        <Box sx={{ display: { xs: "block", sm: "none" }, borderBottom: "1px solid", borderColor: "divider", backgroundColor: "background.paper" }}>
          <Tabs
            value={activeTab}
            onChange={(e, val) => setActiveTab(val)}
            variant="fullWidth"
            textColor="primary"
            indicatorColor="primary"
          >
            <Tab label="All Updates" />
            <Tab label="Priority Inbox" />
          </Tabs>
        </Box>

        {/* Main Content Area */}
        <Container maxWidth="lg" sx={{ py: 4, flex: 1 }}>
          {activeTab === 0 ? (
            <AllNotifications
              viewedIds={viewedIds}
              toggleViewed={toggleViewed}
              markAllAsViewed={markAllAsViewed}
              isUsingMock={isUsingMock}
              setIsUsingMock={setIsUsingMock}
            />
          ) : (
            <PriorityInbox
              viewedIds={viewedIds}
              toggleViewed={toggleViewed}
              isUsingMock={isUsingMock}
              setIsUsingMock={setIsUsingMock}
            />
          )}
        </Container>

        {/* Footer */}
        <Box sx={{ py: 3, borderTop: "1px solid", borderColor: "divider", mt: "auto" }}>
          <Container maxWidth="lg" sx={{ textAlign: "center" }}>
            <Typography variant="caption" color="text.secondary">
              © 2026 Campus Notification Engine. All rights reserved.
            </Typography>
          </Container>
        </Box>

        {/* ─── API Settings Dialog ─── */}
        <Dialog open={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: "16px" } }}>
          <DialogTitle sx={{ fontFamily: "Outfit, sans-serif", fontWeight: 700 }}>API Configuration</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              To connect to a remote staging or evaluation server, enter your student API Bearer Token below.
            </Typography>
            <Typography variant="body2" color="primary.main" sx={{ mb: 3, fontWeight: 500, p: 1.5, bgcolor: "rgba(79, 70, 229, 0.04)", borderRadius: "8px", border: "1px dashed rgba(79, 70, 229, 0.15)" }}>
              <strong>Tip:</strong> Running locally? You do not need a token! Just make sure your local backend server is running by executing <code>cd backend && npm start</code> in your terminal.
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <TextField
                label="API Base URL"
                value={apiBase}
                onChange={(e) => setApiBase(e.target.value)}
                fullWidth
                size="small"
                variant="outlined"
              />
              <TextField
                label="Authorization Bearer Token (VITE_API_TOKEN)"
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                fullWidth
                size="small"
                variant="outlined"
                type="password"
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 2.5 }}>
            <Button onClick={() => setIsSettingsOpen(false)} color="inherit">Cancel</Button>
            <Button onClick={handleSaveSettings} variant="contained" color="primary">Save & Reload</Button>
          </DialogActions>
        </Dialog>

      </Box>
    </ThemeProvider>
  );
}
