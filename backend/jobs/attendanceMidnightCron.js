const cron = require("node-cron");
const db = require("../config/db");
const { sendNotification } = require("../controllers/notificationController");

const TIMEZONE = process.env.TIMEZONE || "Asia/Karachi";

function getDefaultHostel(callback) {
  db.query("SELECT id FROM hostel_locations ORDER BY id ASC LIMIT 1", (err, rows) => {
    if (err) return callback(err);
    callback(null, rows[0] || null);
  });
}

function getStudentsMissingYesterdayAttendance(callback) {
  const sql = `
    SELECT
      s.id AS student_id,
      s.name AS student_name,
      s.email AS student_email,
      s.user_id AS student_user_id
    FROM students s
    LEFT JOIN users u ON s.user_id = u.id
    LEFT JOIN daily_attendance da
      ON da.student_id = s.id
      AND da.attendance_date = DATE_SUB(CURDATE(), INTERVAL 1 DAY)
    WHERE da.id IS NULL
      AND DATE(s.created_at) <= DATE_SUB(CURDATE(), INTERVAL 1 DAY)
      AND (u.id IS NULL OR u.approval_status = 'approved')
    ORDER BY s.name ASC
  `;

  db.query(sql, (err, rows) => {
    if (err) {
      console.error("[Attendance Midnight] Error fetching missing attendance records:", err.message);
      return callback(err);
    }
    console.log(`[Attendance Midnight ${new Date().toLocaleTimeString('en-PK')}] Found ${rows.length} student(s) missing yesterday's attendance`);
    callback(null, rows);
  });
}

function createPendingAttendanceForYesterday(io, student, callback) {
  getDefaultHostel((err, hostel) => {
    if (err) return callback(err);
    if (!hostel) {
      console.error("No hostel configured for pending attendance creation.");
      return callback(new Error("No hostel configured"));
    }

    const insertSql = `
      INSERT INTO daily_attendance
        (student_id, hostel_id, attendance_date, marked_at, latitude, longitude, status, ip_address, device_info)
      VALUES (?, ?, DATE_SUB(CURDATE(), INTERVAL 1 DAY), NULL, NULL, NULL, 'pending', 'system', 'midnight-pending')
    `;

    db.query(insertSql, [student.student_id, hostel.id], (insertErr) => {
      if (insertErr) return callback(insertErr);

      const adminTitle = "Daily Attendance Pending";
      const adminMessage = `${student.student_name} did not mark yesterday's attendance. Status is pending until admin review.`;
      sendNotification(null, "admin", adminTitle, adminMessage, "attendance");
      if (io) {
        io.emit("adminNotification", { message: adminMessage });
      }

      if (student.student_user_id) {
        const studentTitle = "Attendance Pending";
        const studentMessage = "Your yesterday's attendance is pending review by admin.";
        sendNotification(student.student_user_id, "student", studentTitle, studentMessage, "attendance");
        if (io) {
          io.emit("studentNotification", { userId: student.student_user_id, message: studentMessage });
        }
      }

      const parentTitle = "Child Attendance Pending";
      const parentMessage = `${student.student_name} did not mark attendance yesterday. Status is pending review by admin.`;

      db.query(
        `SELECT id FROM users WHERE role = 'parent' AND LOWER(TRIM(student_email)) = LOWER(TRIM(?))`,
        [student.student_email],
        (err, parents) => {
          if (err) {
            console.error("Attendance midnight pending parent lookup error:", err.message);
            return callback(null);
          }

          if (!parents || parents.length === 0) {
            console.log(`[Attendance Midnight] No parents found for student ${student.student_id}`);
            return callback(null);
          }

          parents.forEach((parent) => {
            sendNotification(parent.id, "parent", parentTitle, parentMessage, "attendance");
            if (io) {
              io.emit("parentNotification", { userId: parent.id, message: parentMessage });
            }
          });

          callback(null);
        }
      );
    });
  });
}

function runAttendanceMidnightCron(io) {
  getStudentsMissingYesterdayAttendance((err, students) => {
    if (err) {
      console.error("Attendance midnight cron check failed:", err.message);
      return;
    }

    if (students.length === 0) {
      console.log("[Attendance Midnight] No missing attendance records for yesterday.");
      return;
    }

    console.log(`[Attendance Midnight] Creating pending attendance for ${students.length} student(s) for yesterday.`);

    students.forEach((student) => {
      createPendingAttendanceForYesterday(io, student, (createErr) => {
        if (createErr) {
          console.error("Attendance midnight pending creation error:", createErr.message);
        }
      });
    });
  });
}

function startAttendanceMidnightCron(io) {
  // Run at 00:00 (midnight)
  const cronExpression = "0 0 * * *";

  if (!cron.validate(cronExpression)) {
    console.error(`Invalid attendance midnight cron expression: ${cronExpression}`);
    return null;
  }

  const task = cron.schedule(
    cronExpression,
    () => runAttendanceMidnightCron(io),
    { timezone: TIMEZONE }
  );

  console.log(`Attendance midnight cron scheduled at 00:00 (${TIMEZONE})`);

  return task;
}

module.exports = { startAttendanceMidnightCron, runAttendanceMidnightCron };
