const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/auth");
const {
  getStudentNotifications,
  getAdminNotifications,
  getParentNotifications,
  markAllRead,
  deleteNotification,
  getUnreadCount
} = require("../controllers/notificationController");

router.get("/student", verifyToken, getStudentNotifications);
router.get("/admin", verifyToken, getAdminNotifications);
router.get("/parent", verifyToken, getParentNotifications);
router.put("/read", verifyToken, markAllRead);
router.delete("/:id", verifyToken, deleteNotification);
router.get("/unread-count", verifyToken, getUnreadCount);

module.exports = router;