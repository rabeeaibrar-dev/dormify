const db = require("../config/db");
const { getDistanceInMeters, isValidCoordinates } = require("../utils/haversine");
const { sendNotification } = require("./notificationController");

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.connection?.remoteAddress || "";
}

function formatTimeLabel(dateValue) {
  if (!dateValue) return null;
  return new Date(dateValue).toLocaleString("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function isLateCheckIn(hour, minute) {
  return hour > 22 || (hour === 22 && minute > 0);
}

function isLateAttendanceTime(hour, minute) {
  // After 6:00 PM (18:00), attendance is marked as "late"
  return hour >= 18 || (hour === 18 && minute > 0);
}

function isWithinDailyAttendanceWindow(hour, minute) {
  // Daily attendance can be marked from 8:00 AM to 11:59 PM
  return hour >= 8 && hour <= 23;
}

function getKarachiDate() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" }));
}

function getKarachiTime() {
  const timeString = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const [hourStr, minuteStr] = timeString.split(":");
  return {
    hour: Number(hourStr),
    minute: Number(minuteStr),
  };
}

function isWithinTimeRange(hour, minute, startHour, endHourExclusive) {
  const currentMinutes = hour * 60 + minute;
  return currentMinutes >= startHour * 60 && currentMinutes < endHourExclusive * 60;
}

function getChildStudentId(parentUserId, callback) {
  const sql = `
    SELECT s.id
    FROM users u
    INNER JOIN students s ON LOWER(TRIM(s.email)) = LOWER(TRIM(u.student_email))
    WHERE u.id = ? AND u.role = 'parent'
    LIMIT 1
  `;

  db.query(sql, [parentUserId], (err, rows) => {
    if (err) return callback(err);
    callback(null, rows[0]?.id || null);
  });
}

function notifyAttendanceEvent(req, studentId, eventType, isLate = false) {
  db.query(
    "SELECT name, email FROM students WHERE id = ? LIMIT 1",
    [studentId],
    (err, rows) => {
      if (err || !rows.length) return;

      const { name, email } = rows[0];
      const io = req.app.get("io");
      const timeLabel = formatTimeLabel(new Date());

      if (eventType === "checkout") {
        const adminTitle = "Student Check-Out";
        const adminMessage = `${name} left hostel at ${timeLabel}`;
        sendNotification(null, "admin", adminTitle, adminMessage, "attendance");
        if (io) io.emit("adminNotification", { message: adminMessage });

        db.query(
          `SELECT id FROM users WHERE role = 'parent' AND LOWER(TRIM(student_email)) = LOWER(TRIM(?))`,
          [email],
          (parentErr, parents) => {
            if (parentErr) return;
            parents.forEach((parent) => {
              const parentMessage = `${name} left hostel at ${timeLabel}`;
              sendNotification(parent.id, "parent", "Hostel Leave", parentMessage, "attendance");
              if (io) io.emit("parentNotification", { userId: parent.id, message: parentMessage });
            });
          }
        );
        return;
      }

      const adminTitle = isLate ? "Late Check-In" : "Student Check-In";
      const adminMessage = isLate
        ? `${name} late checked-in at ${timeLabel}`
        : `${name} returned to hostel at ${timeLabel}`;
      sendNotification(null, "admin", adminTitle, adminMessage, "attendance");
      if (io) io.emit("adminNotification", { message: adminMessage });

      db.query(
        `SELECT id FROM users WHERE role = 'parent' AND LOWER(TRIM(student_email)) = LOWER(TRIM(?))`,
        [email],
        (parentErr, parents) => {
          if (parentErr) return;
          parents.forEach((parent) => {
            const parentTitle = isLate ? "Late Check-In" : "Hostel Entry";
            const parentMessage = isLate
              ? `${name} late checked-in at ${timeLabel}`
              : `${name} returned to hostel at ${timeLabel}`;
            sendNotification(parent.id, "parent", parentTitle, parentMessage, "attendance");
            if (io) io.emit("parentNotification", { userId: parent.id, message: parentMessage });
          });
        }
      );
    }
  );
}

function getStudentId(userId, callback) {
  const sql = `
    SELECT s.id
    FROM students s
    INNER JOIN users u ON u.id = ?
    WHERE s.user_id = u.id
       OR LOWER(TRIM(s.email)) = LOWER(TRIM(u.email))
    LIMIT 1
  `;

  db.query(sql, [userId], (err, rows) => {
    if (err) return callback(err);
    if (rows.length === 0) {
      return callback(null, null);
    }
    callback(null, rows[0].id);
  });
}

function getHostel(hostelId, callback) {
  if (hostelId) {
    db.query("SELECT * FROM hostel_locations WHERE id = ?", [hostelId], (err, rows) => {
      if (err) return callback(err);
      callback(null, rows[0] || null);
    });
    return;
  }

  db.query("SELECT * FROM hostel_locations ORDER BY id ASC LIMIT 1", (err, rows) => {
    if (err) return callback(err);
    callback(null, rows[0] || null);
  });
}

// Open outside trip = student left hostel and has not returned yet
const openOutsideTripSql =
  "SELECT id FROM location_logs WHERE student_id = ? AND check_out_time IS NOT NULL AND check_in_time IS NULL ORDER BY id DESC LIMIT 1";

function verifyInsideHostel(latitude, longitude, hostelId, callback) {
  getHostel(hostelId, (err, hostel) => {
    if (err) return callback(err);
    if (!hostel) {
      return callback(null, {
        ok: false,
        status: 404,
        message: "Hostel location not configured. Contact admin.",
      });
    }

    const distance = getDistanceInMeters(
      Number(latitude),
      Number(longitude),
      Number(hostel.latitude),
      Number(hostel.longitude)
    );

    const allowedRadius = Number(hostel.allowed_radius_meters) || 100;
    const metersOutside = Math.max(0, distance - allowedRadius);

    if (distance > allowedRadius) {
      return callback(null, {
        ok: false,
        status: 403,
        message: `You are ${distance}m from hostel center — ${metersOutside}m outside the allowed ${allowedRadius}m premises`,
        distance,
        allowed_radius_meters: allowedRadius,
        meters_outside_premises: metersOutside,
      });
    }

    callback(null, { ok: true, hostel, distance, allowed_radius_meters: allowedRadius });
  });
}

// POST /api/checkout — student leaving hostel (going outside)
exports.checkOut = (req, res) => {
  if (req.user.role !== "student") {
    return res.status(403).json({ success: false, message: "Only students can check out" });
  }

  const latitude = req.body.latitude;
  const longitude = req.body.longitude;
  const hostelId = req.body.hostel_id || null;
  const deviceInfo = req.body.device_info || req.headers["user-agent"] || "";
  const ipAddress = getClientIp(req);

  if (!isValidCoordinates(latitude, longitude)) {
    return res.status(400).json({ success: false, message: "Invalid GPS coordinates" });
  }

  getStudentId(req.user.id, (err, studentId) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });

    if (!studentId) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    db.query(openOutsideTripSql, [studentId], (err, openRows) => {
      if (err) return res.status(500).json({ success: false, message: "Database error" });

      if (openRows.length > 0) {
        return res.status(400).json({
          success: false,
          message: "You are already outside. Check in when you return to the hostel.",
        });
      }

      const { hour, minute } = getKarachiTime();
      if (!isWithinTimeRange(hour, minute, 7, 20)) {
        return res.status(403).json({
          success: false,
          message: "Checkout is only allowed between 7:00 AM and 8:00 PM.",
        });
      }

      verifyInsideHostel(latitude, longitude, hostelId, (err, result) => {
        if (err) return res.status(500).json({ success: false, message: "Database error" });
        if (!result.ok) {
          return res.status(result.status).json({
            success: false,
            message: result.message,
            distance: result.distance,
            allowed_radius_meters: result.allowed_radius_meters,
            meters_outside_premises: result.meters_outside_premises,
          });
        }

        const insertSql = `
          INSERT INTO location_logs
          (student_id, hostel_id, check_out_time, check_out_latitude, check_out_longitude, status, ip_address, device_info)
          VALUES (?, ?, NOW(), ?, ?, 'checked_out', ?, ?)
        `;

        db.query(
          insertSql,
          [studentId, result.hostel.id, latitude, longitude, ipAddress, deviceInfo],
          (err, insertResult) => {
            if (err) {
              console.error("Checkout insert error:", err.message);
              return res.status(500).json({
                success: false,
                message: "Failed to save checkout record. Contact admin if this persists.",
              });
            }

            notifyAttendanceEvent(req, studentId, "checkout");

            res.json({
              success: true,
              message: "Checked out — leaving hostel recorded",
              distance: result.distance,
              log_id: insertResult.insertId,
            });
          }
        );
      });
    });
  });
};

// POST /api/checkin — student returning to hostel
exports.checkIn = (req, res) => {
  if (req.user.role !== "student") {
    return res.status(403).json({ success: false, message: "Only students can check in" });
  }

  const latitude = req.body.latitude;
  const longitude = req.body.longitude;
  const hostelId = req.body.hostel_id || null;
  const deviceInfo = req.body.device_info || req.headers["user-agent"] || "";
  const ipAddress = getClientIp(req);

  if (!isValidCoordinates(latitude, longitude)) {
    return res.status(400).json({ success: false, message: "Invalid GPS coordinates" });
  }

  getStudentId(req.user.id, (err, studentId) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });

    if (!studentId) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    db.query(openOutsideTripSql, [studentId], (err, openRows) => {
      if (err) return res.status(500).json({ success: false, message: "Database error" });

      if (openRows.length === 0) {
        return res.status(400).json({
          success: false,
          message: "You are already inside the hostel. Check out first when leaving.",
        });
      }

      const logId = openRows[0].id;

      verifyInsideHostel(latitude, longitude, hostelId, (err, result) => {
        if (err) return res.status(500).json({ success: false, message: "Database error" });
        if (!result.ok) {
          return res.status(result.status).json({
            success: false,
            message: result.message,
            distance: result.distance,
            allowed_radius_meters: result.allowed_radius_meters,
            meters_outside_premises: result.meters_outside_premises,
          });
        }

        const updateSql = `
          UPDATE location_logs
          SET check_in_time = NOW(),
              check_in_latitude = ?,
              check_in_longitude = ?,
              status = 'checked_in',
              ip_address = ?,
              device_info = ?
          WHERE id = ?
        `;

        db.query(
          updateSql,
          [latitude, longitude, ipAddress, deviceInfo, logId],
          (err) => {
            if (err) return res.status(500).json({ success: false, message: "Database error" });

            const { hour, minute } = getKarachiTime();
            const lateCheckIn = isLateCheckIn(hour, minute);
            notifyAttendanceEvent(req, studentId, "checkin", lateCheckIn);

            res.json({
              success: true,
              message: lateCheckIn
                ? "Late checked in — welcome back to hostel"
                : "Checked in — welcome back to hostel",
              distance: result.distance,
            });
          }
        );
      });
    });
  });
};

function fetchAttendanceForStudent(studentId, date, callback) {
  let sql = `
    SELECT ll.*, hl.hostel_name,
      CASE
        WHEN ll.check_in_time IS NOT NULL AND TIME(ll.check_in_time) > '22:00:00' THEN 'Late checked-in'
        WHEN ll.check_in_time IS NOT NULL THEN 'Returned'
        WHEN ll.check_out_time IS NOT NULL THEN 'Outside'
        ELSE ll.status
      END AS display_status
    FROM location_logs ll
    JOIN hostel_locations hl ON ll.hostel_id = hl.id
    WHERE ll.student_id = ? AND ll.check_out_time IS NOT NULL
  `;
  const params = [studentId];

  if (date) {
    sql += " AND DATE(ll.check_out_time) = ?";
    params.push(date);
  }

  sql += " ORDER BY ll.check_out_time DESC";

  db.query(sql, params, (err, logs) => {
    if (err) return callback(err);

    db.query(openOutsideTripSql, [studentId], (openErr, openRows) => {
      if (openErr) return callback(openErr);

      const isOutside = openRows.length > 0;
      const isInsideHostel = !isOutside;

      callback(null, {
        is_inside_hostel: isInsideHostel,
        next_action: isInsideHostel ? "checkout" : "checkin",
        logs,
      });
    });
  });
}

// GET /api/my-attendance
exports.myAttendance = (req, res) => {
  if (req.user.role !== "student") {
    return res.status(403).json({ success: false, message: "Only students can view this" });
  }

  const date = req.query.date || null;

  getStudentId(req.user.id, (err, studentId) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });

    if (!studentId) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    fetchAttendanceForStudent(studentId, date, (err, data) => {
      if (err) return res.status(500).json({ success: false, message: "Database error" });
      res.json({ success: true, ...data });
    });
  });
};

// GET /api/parent/child-attendance
exports.childAttendance = (req, res) => {
  if (req.user.role !== "parent") {
    return res.status(403).json({ success: false, message: "Parents only" });
  }

  const date = req.query.date || null;

  getChildStudentId(req.user.id, (err, studentId) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });

    if (!studentId) {
      return res.status(404).json({ success: false, message: "No linked student found" });
    }

    fetchAttendanceForStudent(studentId, date, (fetchErr, data) => {
      if (fetchErr) return res.status(500).json({ success: false, message: "Database error" });
      res.json({ success: true, ...data });
    });
  });
};

// GET /api/hostel-location (student can see hostel info)
exports.getHostelLocation = (req, res) => {
  getHostel(req.query.hostel_id || null, (err, hostel) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });

    if (!hostel) {
      return res.status(404).json({ success: false, message: "Hostel not found" });
    }

    res.json({ success: true, hostel });
  });
};

// ----- ADMIN -----

exports.getAllHostels = (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin only" });
  }

  db.query("SELECT * FROM hostel_locations ORDER BY id DESC", (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });
    res.json({ success: true, hostels: rows });
  });
};

exports.addHostel = (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin only" });
  }

  const { hostel_name, latitude, longitude, allowed_radius_meters } = req.body;

  if (!hostel_name || !isValidCoordinates(latitude, longitude)) {
    return res.status(400).json({ success: false, message: "Invalid hostel data" });
  }

  const radius = allowed_radius_meters || 100;

  db.query(
    "INSERT INTO hostel_locations (hostel_name, latitude, longitude, allowed_radius_meters) VALUES (?, ?, ?, ?)",
    [hostel_name, latitude, longitude, radius],
    (err, result) => {
      if (err) return res.status(500).json({ success: false, message: "Database error" });

      res.status(201).json({
        success: true,
        message: "Hostel location added",
        id: result.insertId,
      });
    }
  );
};

exports.updateHostel = (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin only" });
  }

  const { id } = req.params;
  const { hostel_name, latitude, longitude, allowed_radius_meters } = req.body;

  if (!hostel_name || !isValidCoordinates(latitude, longitude)) {
    return res.status(400).json({ success: false, message: "Invalid hostel data" });
  }

  db.query(
    "UPDATE hostel_locations SET hostel_name=?, latitude=?, longitude=?, allowed_radius_meters=? WHERE id=?",
    [hostel_name, latitude, longitude, allowed_radius_meters || 100, id],
    (err, result) => {
      if (err) return res.status(500).json({ success: false, message: "Database error" });

      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: "Hostel not found" });
      }

      res.json({ success: true, message: "Hostel location updated" });
    }
  );
};

exports.getAttendanceLogs = (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin only" });
  }

  const { date, student_id } = req.query;

  let sql = `
    SELECT ll.*, s.name AS student_name, s.roll_no, hl.hostel_name,
      CASE
        WHEN ll.check_in_time IS NOT NULL AND TIME(ll.check_in_time) > '22:00:00' THEN 'Late checked-in'
        WHEN ll.check_in_time IS NOT NULL THEN 'Returned'
        WHEN ll.check_out_time IS NOT NULL THEN 'Outside'
        ELSE ll.status
      END AS display_status
    FROM location_logs ll
    JOIN students s ON ll.student_id = s.id
    JOIN hostel_locations hl ON ll.hostel_id = hl.id
    WHERE ll.check_out_time IS NOT NULL
  `;
  const params = [];

  if (date) {
    sql += " AND DATE(ll.check_out_time) = ?";
    params.push(date);
  }

  if (student_id) {
    sql += " AND ll.student_id = ?";
    params.push(student_id);
  }

  sql += " ORDER BY ll.check_out_time DESC";

  db.query(sql, params, (err, logs) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });
    res.json({ success: true, logs });
  });
};

function fetchDailyAttendanceForStudent(studentId, callback) {
  const todaySql = `
    SELECT da.id, da.student_id, da.hostel_id, da.attendance_date, da.marked_at, da.latitude, da.longitude, da.status, 
           da.ip_address, da.device_info, da.admin_updated_at, da.admin_updated_by, da.previous_status, 
           hl.hostel_name
    FROM daily_attendance da
    JOIN students s ON da.student_id = s.id
    LEFT JOIN hostel_locations hl ON da.hostel_id = hl.id
    WHERE da.student_id = ?
      AND da.attendance_date = CURDATE()
      AND da.attendance_date >= DATE(s.created_at)
    LIMIT 1
  `;

  const historySql = `
    SELECT da.id, da.student_id, da.hostel_id, da.attendance_date, da.marked_at, da.latitude, da.longitude, da.status, 
           da.ip_address, da.device_info, da.admin_updated_at, da.admin_updated_by, da.previous_status, 
           hl.hostel_name
    FROM daily_attendance da
    JOIN students s ON da.student_id = s.id
    LEFT JOIN hostel_locations hl ON da.hostel_id = hl.id
    WHERE da.student_id = ?
      AND da.attendance_date >= DATE(s.created_at)
    ORDER BY da.attendance_date DESC
    LIMIT 60
  `;

  db.query(todaySql, [studentId], (err, todayRows) => {
    if (err) return callback(err);

    db.query(historySql, [studentId], (historyErr, records) => {
      if (historyErr) return callback(historyErr);

      callback(null, {
        marked_today: todayRows.length > 0,
        today_record: todayRows[0] || null,
        records,
      });
    });
  });
}

// POST /api/daily-attendance/mark
exports.markDailyAttendance = (req, res) => {
  if (req.user.role !== "student") {
    return res.status(403).json({ success: false, message: "Only students can mark daily attendance" });
  }

  const latitude = req.body.latitude;
  const longitude = req.body.longitude;
  const hostelId = req.body.hostel_id || null;
  const deviceInfo = req.body.device_info || req.headers["user-agent"] || "";
  const ipAddress = getClientIp(req);

  if (!isValidCoordinates(latitude, longitude)) {
    return res.status(400).json({ success: false, message: "Invalid GPS coordinates" });
  }

  getStudentId(req.user.id, (err, studentId) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });
    if (!studentId) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    db.query(
      "SELECT id, status FROM daily_attendance WHERE student_id = ? AND attendance_date = CURDATE()",
      [studentId],
      (checkErr, existing) => {
        if (checkErr) return res.status(500).json({ success: false, message: "Database error" });

        if (existing.length > 0) {
          return res.status(400).json({
            success: false,
            message: "You have already marked today's attendance.",
          });
        }

        const { hour, minute } = getKarachiTime();
        // Allow marking from 8:00 AM to 11:59 PM
        if (!isWithinDailyAttendanceWindow(hour, minute)) {
          return res.status(403).json({
            success: false,
            message: "Daily attendance can only be marked between 8:00 AM and 11:59 PM.",
          });
        }

        verifyInsideHostel(latitude, longitude, hostelId, (verifyErr, result) => {
          if (verifyErr) return res.status(500).json({ success: false, message: "Database error" });
          if (!result.ok) {
            return res.status(result.status).json({
              success: false,
              message: result.message,
              distance: result.distance,
              allowed_radius_meters: result.allowed_radius_meters,
              meters_outside_premises: result.meters_outside_premises,
            });
          }

          // Determine if it's late attendance (after 6:00 PM)
          const attendanceStatus = isLateAttendanceTime(hour, minute) ? "late" : "present";

          const insertSql = `
            INSERT INTO daily_attendance
            (student_id, hostel_id, attendance_date, marked_at, latitude, longitude, status, ip_address, device_info)
            VALUES (?, ?, CURDATE(), NOW(), ?, ?, ?, ?, ?)
          `;

          db.query(
            insertSql,
            [studentId, result.hostel.id, latitude, longitude, attendanceStatus, ipAddress, deviceInfo],
            (insertErr, insertResult) => {
              if (insertErr) {
                console.error("Daily attendance insert error:", insertErr.message);
                return res.status(500).json({ success: false, message: "Failed to mark attendance" });
              }

              // Send notification to admin and parents about late attendance
              if (attendanceStatus === "late") {
                db.query(
                  "SELECT name, email FROM students WHERE id = ? LIMIT 1",
                  [studentId],
                  (studentErr, studentRows) => {
                    if (!studentErr && studentRows.length > 0) {
                      const { name, email } = studentRows[0];
                      const timeLabel = formatTimeLabel(new Date());
                      const adminTitle = "Late Daily Attendance";
                      const adminMessage = `${name} marked late attendance at ${timeLabel}`;
                      sendNotification(null, "admin", adminTitle, adminMessage, "attendance");
                      const io = req.app.get("io");
                      if (io) io.emit("adminNotification", { message: adminMessage });

                      db.query(
                        `SELECT id FROM users WHERE role = 'parent' AND LOWER(TRIM(student_email)) = LOWER(TRIM(?))`,
                        [email],
                        (parentErr, parents) => {
                          if (!parentErr) {
                            parents.forEach((parent) => {
                              const parentMessage = `${name} marked late attendance at ${timeLabel}`;
                              sendNotification(parent.id, "parent", "Late Attendance", parentMessage, "attendance");
                              if (io) io.emit("parentNotification", { userId: parent.id, message: parentMessage });
                            });
                          }
                        }
                      );
                    }
                  }
                );
              }

              res.json({
                success: true,
                message: attendanceStatus === "late" 
                  ? "Late attendance marked successfully" 
                  : "Daily attendance marked successfully",
                attendance_status: attendanceStatus,
                distance: result.distance,
                id: insertResult.insertId,
              });
            }
          );
        });
      }
    );
  });
};

// GET /api/daily-attendance/my
exports.myDailyAttendance = (req, res) => {
  if (req.user.role !== "student") {
    return res.status(403).json({ success: false, message: "Only students can view this" });
  }

  getStudentId(req.user.id, (err, studentId) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });
    if (!studentId) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    fetchDailyAttendanceForStudent(studentId, (fetchErr, data) => {
      if (fetchErr) return res.status(500).json({ success: false, message: "Database error" });
      res.json({ success: true, ...data });
    });
  });
};

// GET /api/parent/child-daily-attendance
exports.childDailyAttendance = (req, res) => {
  if (req.user.role !== "parent") {
    return res.status(403).json({ success: false, message: "Parents only" });
  }

  getChildStudentId(req.user.id, (err, studentId) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });
    if (!studentId) {
      return res.status(404).json({ success: false, message: "No linked student found" });
    }

    fetchDailyAttendanceForStudent(studentId, (fetchErr, data) => {
      if (fetchErr) return res.status(500).json({ success: false, message: "Database error" });
      res.json({ success: true, ...data });
    });
  });
};

// GET /api/admin/daily-attendance
exports.getAdminDailyAttendance = (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin only" });
  }

  const date = req.query.date || new Date().toISOString().split("T")[0];
  const studentId = req.query.student_id || null;

  let sql = `
    SELECT
      s.id AS student_id,
      s.name AS student_name,
      s.roll_no,
      s.email,
      da.id AS attendance_id,
      da.attendance_date,
      da.marked_at,
      da.status,
      da.admin_updated_at,
      da.previous_status,
      hl.hostel_name
    FROM students s
    LEFT JOIN users u ON s.user_id = u.id
    LEFT JOIN daily_attendance da ON da.student_id = s.id AND da.attendance_date = ?
    LEFT JOIN hostel_locations hl ON da.hostel_id = hl.id
    WHERE u.id IS NULL OR u.approval_status = 'approved'
  `;
  const params = [date];

  if (studentId) {
    sql += " AND s.id = ?";
    params.push(studentId);
  }

  sql += " AND DATE(s.created_at) <= ?";
  params.push(date);
  sql += " ORDER BY s.name ASC";

  db.query(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });

    const records = rows.map((row) => {
      const queryDate = new Date(date);
      const karachiNow = getKarachiDate();
      karachiNow.setHours(0, 0, 0, 0);
      queryDate.setHours(0, 0, 0, 0);
      
      const isToday = queryDate.getTime() === karachiNow.getTime();
      const isFuture = queryDate.getTime() > karachiNow.getTime();
      
      let status = "absent";
      let display_status = "Absent";
      
      if (row.attendance_id) {
        // If attendance record exists, use actual status
        status = row.status;
        display_status = row.status === "late" ? "Late Attendance" : row.status.charAt(0).toUpperCase() + row.status.slice(1);
      } else if (isFuture) {
        // Future dates - attendance not yet available
        status = "not-available";
        display_status = "—";
      } else if (isToday) {
        // If no record and viewing today, check if marking window is open
        const { hour: hours, minute: minutes } = getKarachiTime();
        const currentMinutes = hours * 60 + minutes;
        
        // Marking window: 08:00 AM (480) to 11:59 PM (1439)
        const markingStart = 8 * 60;      // 480 minutes
        const markingEnd = 23 * 60 + 59;  // 1439 minutes
        
        if (currentMinutes < markingStart) {
          // Before marking window starts - don't show absent yet
          status = "not-opened";
          display_status = "Not Yet Opened";
        } else if (currentMinutes <= markingEnd) {
          // During marking window - show as not marked
          status = "not-marked";
          display_status = "Not Marked";
        } else {
          // After marking window - will be handled by cron to create pending/absent
          status = "absent";
          display_status = "Absent";
        }
      }
      
      return {
        student_id: row.student_id,
        student_name: row.student_name,
        roll_no: row.roll_no,
        email: row.email,
        attendance_date: date,
        marked_at: row.marked_at,
        status: status,
        display_status: display_status,
        admin_updated_at: row.admin_updated_at,
        previous_status: row.previous_status,
        hostel_name: row.hostel_name,
        attendance_id: row.attendance_id,
      };
    });

    const presentCount = records.filter((r) => r.status === "present").length;
    const lateCount = records.filter((r) => r.status === "late").length;
    const pendingCount = records.filter((r) => r.status === "pending").length;
    const absentCount = records.filter((r) => r.status === "absent").length;

    res.json({
      success: true,
      date,
      total_students: records.length,
      present_count: presentCount,
      late_count: lateCount,
      pending_count: pendingCount,
      absent_count: absentCount,
      records,
    });
  });
};

exports.getStudentsInside = (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin only" });
  }

  const sql = `
    SELECT s.id AS student_id, s.name AS student_name, s.roll_no, s.email,
           hl.hostel_name,
           ll.check_in_time AS last_return_time
    FROM students s
    LEFT JOIN location_logs outside_trip ON outside_trip.student_id = s.id
      AND outside_trip.check_out_time IS NOT NULL
      AND outside_trip.check_in_time IS NULL
    LEFT JOIN location_logs ll ON ll.student_id = s.id
      AND ll.check_in_time IS NOT NULL
      AND ll.id = (
        SELECT MAX(id) FROM location_logs
        WHERE student_id = s.id AND check_in_time IS NOT NULL
      )
    LEFT JOIN hostel_locations hl ON hl.id = COALESCE(ll.hostel_id, (SELECT id FROM hostel_locations ORDER BY id LIMIT 1))
    WHERE outside_trip.id IS NULL
    ORDER BY s.name ASC
  `;

  db.query(sql, (err, students) => {
    if (err) return res.status(500).json({ success: false, message: "Database error" });
    res.json({ success: true, count: students.length, students });
  });
};

// PUT /api/admin/daily-attendance/:attendance_id/update-status
// Admin can update attendance status within 24 hours after the attendance date
exports.updateAttendanceStatus = (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin only" });
  }

  const { attendance_id } = req.params;
  const { new_status } = req.body;

  // Validate status
  const validStatuses = ["present", "late", "pending", "absent"];
  if (!validStatuses.includes(new_status)) {
    return res.status(400).json({ 
      success: false, 
      message: "Invalid status. Must be one of: present, late, pending, absent" 
    });
  }

  db.query(
    "SELECT id, attendance_date, status FROM daily_attendance WHERE id = ?",
    [attendance_id],
    (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: "Database error" });
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: "Attendance record not found" });
      }

      const record = rows[0];
      const attendanceDate = new Date(record.attendance_date);
      const now = new Date();
      const dateCreated = new Date(record.attendance_date);
      dateCreated.setDate(dateCreated.getDate() + 1); // Allow updates for 24 hours after the date
      dateCreated.setHours(23, 59, 59, 999);

      if (now > dateCreated) {
        return res.status(403).json({
          success: false,
          message: "Cannot update attendance. Must be within 24 hours after the attendance date.",
        });
      }

      // Get admin ID if this is admin user (not supported yet, but we can add it)
      // For now, we'll just store NULL
      const updateSql = `
        UPDATE daily_attendance
        SET 
          previous_status = ?,
          status = ?,
          admin_updated_at = NOW(),
          admin_updated_by = NULL
        WHERE id = ?
      `;

      db.query(updateSql, [record.status, new_status, attendance_id], (updateErr) => {
        if (updateErr) {
          console.error("Update attendance error:", updateErr.message);
          return res.status(500).json({ success: false, message: "Failed to update attendance" });
        }

        res.json({
          success: true,
          message: "Attendance status updated successfully",
          old_status: record.status,
          new_status: new_status,
          admin_updated_at: new Date(),
        });
      });
    }
  );
};
