const express = require("express");
const router = express.Router();
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

router.get("/overview", verifyToken, async (req, res) => {
  const user_id = req.user.id;

  try {
    // Step 1: student_id fetch karo
    const [studentRows] = await db.promise().query(
      `SELECT id FROM students WHERE user_id = ?`, [user_id]
    );
    if (studentRows.length === 0) return res.status(404).json({ message: "Student not found" });
    const student_id = studentRows[0].id;

    // Step 2: Room info fetch karo
    const [roomRows] = await db.promise().query(
      `SELECT r.room_no, r.floor, r.type 
       FROM room_allocations ra 
       JOIN rooms r ON ra.room_id = r.id 
       WHERE ra.student_id = ? LIMIT 1`,
      [student_id]
    );
    const room = roomRows[0] || null;

    // Step 3: Fee status fetch karo
    const [feeRows] = await db.promise().query(
      `SELECT amount, status, due_date 
       FROM fees 
       WHERE student_id = ? 
       ORDER BY created_at DESC LIMIT 1`,
      [student_id]
    );
    const fee = feeRows[0] || null;

    // Step 4: Unread notifications count
    const [[{ notifications }]] = await db.promise().query(
      `SELECT COUNT(*) AS notifications FROM notifications WHERE user_id = ? AND role = 'student' AND is_read = 0`,
      [user_id]
    );

    // Step 5: Attendance summary
    const [todayLogs] = await db.promise().query(
      `SELECT check_out_time, check_in_time, status
       FROM location_logs
       WHERE student_id = ? AND check_out_time IS NOT NULL AND DATE(check_out_time) = CURDATE()
       ORDER BY check_out_time DESC LIMIT 1`,
      [student_id]
    );

    const [[openTrip]] = await db.promise().query(
      `SELECT check_out_time FROM location_logs
       WHERE student_id = ? AND check_out_time IS NOT NULL AND check_in_time IS NULL
       ORDER BY id DESC LIMIT 1`,
      [student_id]
    );

    const [[{ monthDays }]] = await db.promise().query(
      `SELECT COUNT(DISTINCT DATE(check_out_time)) AS monthDays
       FROM location_logs
       WHERE student_id = ? AND check_out_time IS NOT NULL
         AND MONTH(check_out_time) = MONTH(CURDATE())
         AND YEAR(check_out_time) = YEAR(CURDATE())`,
      [student_id]
    );

    const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
    const attendancePercent = Math.round((Number(monthDays) / daysInMonth) * 100);

    let todayStatus = "Inside Hostel";
    if (openTrip) {
      todayStatus = "Outside Hostel";
    } else if (todayLogs.length > 0) {
      todayStatus = todayLogs[0].check_in_time ? "Returned" : "Outside Hostel";
    }

    const attendance = {
      today_check_out: todayLogs[0]?.check_out_time || openTrip?.check_out_time || null,
      today_check_in: todayLogs[0]?.check_in_time || null,
      today_status: todayStatus,
      month_percent: attendancePercent,
      is_inside_hostel: !openTrip,
    };

    res.json({
      success: true,
      data: { room, fee, notifications, attendance }
    });

  } catch (err) {
    console.error("Student overview error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;