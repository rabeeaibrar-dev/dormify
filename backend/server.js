const express = require("express");
const cors = require("cors");
const http = require("http");
const cron = require("node-cron");
const { Server } = require("socket.io");
require("dotenv").config();

const app = express();

// ======================
// MIDDLEWARE
// ======================
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

// ======================
// TEST ROUTE
// ======================
app.get("/", (req, res) => {
  res.json({
    message: "Backend is running",
    attendance_flow: "hostel-checkout-first-v2",
  });
});

// ======================
// ROUTES
// ======================

// Auth routes
app.use("/api/auth", require("./routes/auth"));

// Student routes
app.use("/api/students", require("./routes/studentRoutes"));

// Room routes
app.use("/api/rooms", require("./routes/roomRoutes"));

// Fee routes
app.use("/api/fees", require("./routes/feeRoutes"));

// Challan routes
app.use("/api/challans", require("./routes/challanRoutes"));

// Complaint routes
app.use("/api/complaints", require("./routes/complaintRoutes"));

// Reprts Routes
const reportsRoutes = require("./routes/reportsRoutes");
app.use("/api/reports", reportsRoutes);

// admin overview
const adminOverviewRoute = require("./routes/adminOverview");
app.use("/api/admin", adminOverviewRoute);

// student overview
const studentOverviewRoute = require("./routes/studentOverview");
app.use("/api/student", studentOverviewRoute);

// notifications
app.use("/api/notifications", require("./routes/notifications"));

// contact us
app.use("/api", require("./routes/contactRoutes"));

// geofencing attendance
app.use("/api", require("./routes/attendanceRoutes"));

// profile (student & parent)
app.use("/api/profile", require("./routes/profileRoutes"));

// mess menu shared by admin and student pages
app.use("/api/mess", require("./routes/messRoutes"));

// ======================
// SOCKET SETUP
// ======================
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT"],
  },
});

// make io accessible in controllers
app.set("io", io);

// ======================
// SCHEDULED JOBS
// ======================
const { startCurfewCron } = require("./jobs/curfewCron");
const { startDailyAttendanceReminderCron, startStudentAttendanceReminderCrons } = require("./jobs/dailyAttendanceReminderCron");
const { startAttendanceMidnightCron } = require("./jobs/attendanceMidnightCron");
const { sendOverdueFeeReminders } = require("./controllers/feeController");
startCurfewCron(io);
startDailyAttendanceReminderCron(io);
startStudentAttendanceReminderCrons(io);
startAttendanceMidnightCron(io);

cron.schedule("0 9 * * *", () => {
  sendOverdueFeeReminders();
});

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // broadcast notifications
  socket.on("notification", (data) => {
    io.emit("notification", data);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

// ======================
// SERVER START
// ======================
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});