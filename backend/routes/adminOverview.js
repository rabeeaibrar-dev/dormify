const express = require("express");
const router = express.Router();
const db = require("../config/db"); // apna db connection
const verifyToken = require("../middleware/auth"); // apna JWT middleware

router.get("/overview", verifyToken, async (req, res) => {
  try {
    const [[{ totalStudents }]] = await db.promise().query(
      "SELECT COUNT(*) AS totalStudents FROM students"
    );

    const [[{ totalRooms }]] = await db.promise().query(
      "SELECT COUNT(*) AS totalRooms FROM rooms"
    );

    const [[{ feesCollected }]] = await db.promise().query(
      "SELECT COALESCE(SUM(amount), 0) AS feesCollected FROM fees WHERE status = 'Paid' AND MONTH(due_date) = MONTH(CURDATE()) AND YEAR(due_date) = YEAR(CURDATE())"
    );

    const [[{ pendingComplaints }]] = await db.promise().query(
      "SELECT COUNT(*) AS pendingComplaints FROM complaints WHERE status = 'Pending'"
    );

    const [[{ notifications }]] = await db.promise().query(
      "SELECT COUNT(*) AS notifications FROM notifications"
    );

    res.json({
      success: true,
      data: {
        totalStudents,
        totalRooms,
        feesCollected,
        pendingComplaints,
        notifications,
      },
    });
  } catch (err) {
    console.error("Overview error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;