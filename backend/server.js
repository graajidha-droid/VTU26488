const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

// Load Environment Variables
dotenv.config({ path: path.join(__dirname, ".env") });

const { connectDB } = require("./config/db");
const { initializeQueue } = require("./config/queue");
const { startWorker } = require("./services/queue.worker");
const { Notification } = require("./models");
const notificationRoutes = require("./routes/notification.routes");
const errorHandler = require("./middleware/error");
const { requestLogger } = require("./middleware/logger");

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors());

// Parse JSON Body
app.use(express.json());

// Winston Request Logger
app.use(requestLogger);

// Health Check API
app.get("/health", (req, res) => {
  res.status(200).json({ status: "healthy", timestamp: new Date() });
});

// Register Routes
app.use("/api/notifications", notificationRoutes);

// Centralized Error Handling Middleware
app.use(errorHandler);

// Database Seeder for Local Testing
async function seedDatabase() {
  try {
    const count = await Notification.count();
    if (count === 0) {
      console.log("Database: Seeding mock notifications for student STU001...");
      const mockNotifications = [
        {
          student_id: "STU001",
          type: "Placement",
          message: "Google Software Engineer Internship drive for 2027 grads is open. Apply by tomorrow!",
          is_read: false,
          timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 mins ago
          priority_score: 3.0 * Math.exp(-0.05 * 0.5),
          metadata: { company: "Google", deadline: "2026-06-18" }
        },
        {
          student_id: "STU001",
          type: "Result",
          message: "Semester 5 End-Semester examination results have been published on the student portal.",
          is_read: false,
          timestamp: new Date(Date.now() - 1000 * 60 * 120), // 2 hours ago
          priority_score: 2.0 * Math.exp(-0.05 * 2.0),
          metadata: { semester: "5th Sem" }
        },
        {
          student_id: "STU001",
          type: "Event",
          message: "HackAfford 2026 Hackathon registrations are officially open. Top cash prize of ₹1,00,000!",
          is_read: false,
          timestamp: new Date(Date.now() - 1000 * 60 * 240), // 4 hours ago
          priority_score: 1.0 * Math.exp(-0.05 * 4.0),
          metadata: { venue: "Main Auditorium" }
        },
        {
          student_id: "STU001",
          type: "Placement",
          message: "Microsoft SDE-1 placement drive scheduled for next Monday. Check your slot bookings.",
          is_read: false,
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8), // 8 hours ago
          priority_score: 3.0 * Math.exp(-0.05 * 8.0),
          metadata: { company: "Microsoft" }
        },
        {
          student_id: "STU001",
          type: "Event",
          message: "Guest lecture on 'Generative AI and Agentic Systems' by Google DeepMind team at 2:00 PM.",
          is_read: true,
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 18), // 18 hours ago
          priority_score: 1.0 * Math.exp(-0.05 * 18.0),
          metadata: { speaker: "DeepMind Team", hall: "Seminar Hall A" }
        },
        {
          student_id: "STU001",
          type: "Result",
          message: "Internal Assessment marks for Advanced Algorithms and Graph Theory have been uploaded.",
          is_read: false,
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 30), // 30 hours ago
          priority_score: 2.0 * Math.exp(-0.05 * 30.0),
          metadata: { course: "Advanced Algorithms" }
        },
        {
          student_id: "STU001",
          type: "Placement",
          message: "Amazon Applied Scientist recruitment criteria updated. CSE & ECE branches are eligible.",
          is_read: true,
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 72), // 3 days ago
          priority_score: 3.0 * Math.exp(-0.05 * 72.0),
          metadata: { company: "Amazon" }
        },
        {
          student_id: "STU001",
          type: "Result",
          message: "Re-evaluation results for Semester 4 are now live. Verify grade cards before graduation.",
          is_read: false,
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 120), // 5 days ago
          priority_score: 2.0 * Math.exp(-0.05 * 120.0),
          metadata: {}
        },
        {
          student_id: "STU001",
          type: "Event",
          message: "Annual Cultural Fest 'AffordSpree 2026' registration portal closes tonight at 11:59 PM.",
          is_read: false,
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 160), // 6.6 days ago
          priority_score: 1.0 * Math.exp(-0.05 * 160.0),
          metadata: {}
        },
        {
          student_id: "STU001",
          type: "Placement",
          message: "Infosys InfyTQ hiring registration links are open. Complete the certifications to apply.",
          is_read: true,
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 240), // 10 days ago
          priority_score: 3.0 * Math.exp(-0.05 * 240.0),
          metadata: {}
        },
        {
          student_id: "STU001",
          type: "Event",
          message: "Campus Cleanliness Drive on Saturday morning. Meet at the main lawns at 8:00 AM.",
          is_read: true,
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 300), // 12.5 days ago
          priority_score: 1.0 * Math.exp(-0.05 * 300.0),
          metadata: {}
        },
        {
          student_id: "STU001",
          type: "Result",
          message: "Practical Lab examination schedule published. Slots cannot be swapped under any circumstance.",
          is_read: true,
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 400), // 16.6 days ago
          priority_score: 2.0 * Math.exp(-0.05 * 400.0),
          metadata: {}
        }
      ];

      // Add a duplicate set for student STU002 as well to demonstrate targeting
      const stu002Notifications = mockNotifications.map(n => ({
        ...n,
        student_id: "STU002"
      }));

      await Notification.bulkCreate([...mockNotifications, ...stu002Notifications]);
      console.log("Database: Seeding completed successfully.");
    }
  } catch (err) {
    console.error("Database: Error seeding database:", err);
  }
}

// Start Server
const startServer = async () => {
  // 1. Connect database
  await connectDB();

  // 2. Run mock seeders
  await seedDatabase();

  // 3. Initialize background BullMQ / In-Memory Queue
  initializeQueue();

  // 4. Start background queue workers
  startWorker();

  // 5. Open socket listener
  app.listen(PORT, () => {
    console.log(`Server: Active in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`);
  });
};

startServer();
