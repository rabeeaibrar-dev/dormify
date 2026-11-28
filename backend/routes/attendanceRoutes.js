const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/auth");
const {
  checkIn,
  checkOut,
  myAttendance,
  getHostelLocation,
  getAllHostels,
  addHostel,
  updateHostel,
  getAttendanceLogs,
  getStudentsInside,
  childAttendance,
  markDailyAttendance,
  myDailyAttendance,
  childDailyAttendance,
  getAdminDailyAttendance,
  updateAttendanceStatus,
} = require("../controllers/attendanceController");

// Student routes
router.post("/checkin", verifyToken, checkIn);
router.post("/checkout", verifyToken, checkOut);
router.get("/my-attendance", verifyToken, myAttendance);
router.get("/parent/child-attendance", verifyToken, childAttendance);
router.post("/daily-attendance/mark", verifyToken, markDailyAttendance);
router.get("/daily-attendance/my", verifyToken, myDailyAttendance);
router.get("/parent/child-daily-attendance", verifyToken, childDailyAttendance);
router.get("/hostel-location", verifyToken, getHostelLocation);

// Admin routes
router.get("/admin/hostel-locations", verifyToken, getAllHostels);
router.post("/admin/hostel-locations", verifyToken, addHostel);
router.put("/admin/hostel-locations/:id", verifyToken, updateHostel);
router.get("/admin/attendance-logs", verifyToken, getAttendanceLogs);
router.get("/admin/students-inside", verifyToken, getStudentsInside);
router.get("/admin/daily-attendance", verifyToken, getAdminDailyAttendance);
router.put("/admin/daily-attendance/:attendance_id/update-status", verifyToken, updateAttendanceStatus);

module.exports = router;
