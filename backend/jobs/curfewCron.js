const cron = require("node-cron");
const db = require("../config/db");
const { sendNotification } = require("../controllers/notificationController");

const CURFEW_HOUR = Number(process.env.CURFEW_HOUR) || 22;
const CURFEW_MINUTE = Number(process.env.CURFEW_MINUTE) || 0;
const TIMEZONE = process.env.TIMEZONE || "Asia/Karachi";

function formatTimeLabel(dateValue) {
  if (!dateValue) return "unknown time";
  return new Date(dateValue).toLocaleString("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatClockTime(hour, minute) {
  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = ((hour + 11) % 12) + 1;
  const time12 = `${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`;
  const time24 = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  return `${time12} (${time24})`;
}

function getStudentsOutsideCurfew(callback) {
  const sql = `
    SELECT
      s.id AS student_id,
      s.name AS student_name,
      s.email AS student_email,
      ll.id AS location_log_id,
      ll.check_out_time
    FROM location_logs ll
    INNER JOIN students s ON ll.student_id = s.id
    WHERE ll.check_out_time IS NOT NULL
      AND ll.check_in_time IS NULL
    ORDER BY s.name ASC
  `;

  db.query(sql, (err, rows) => {
    if (err) return callback(err);
    callback(null, rows);
  });
}

function alreadyAlertedToday(studentId, callback) {
  db.query(
    "SELECT id FROM curfew_alerts WHERE student_id = ? AND alert_date = CURDATE() LIMIT 1",
    [studentId],
    (err, rows) => {
      if (err) return callback(err);
      callback(null, rows.length > 0);
    }
  );
}

function recordCurfewAlert(studentId, locationLogId, callback) {
  db.query(
    "INSERT INTO curfew_alerts (student_id, location_log_id, alert_date) VALUES (?, ?, CURDATE())",
    [studentId, locationLogId],
    (err) => callback(err)
  );
}

function notifyCurfewViolation(io, student, curfewLabel) {
  const checkoutTime = formatTimeLabel(student.check_out_time);
  const adminTitle = "Curfew Alert";
  const adminMessage = `${student.student_name} is still outside hostel after ${curfewLabel} curfew (checked out at ${checkoutTime}).`;
  const parentTitle = "Curfew Alert";
  const parentMessage = `${student.student_name} has not returned to the hostel by ${curfewLabel} curfew. Left at ${checkoutTime}.`;

  sendNotification(null, "admin", adminTitle, adminMessage, "curfew");
  if (io) io.emit("adminNotification", { message: adminMessage });

  db.query(
    `SELECT id FROM users WHERE role = 'parent' AND LOWER(TRIM(student_email)) = LOWER(TRIM(?))`,
    [student.student_email],
    (err, parents) => {
      if (err) {
        console.error("Curfew parent lookup error:", err.message);
        return;
      }

      parents.forEach((parent) => {
        sendNotification(parent.id, "parent", parentTitle, parentMessage, "curfew");
        if (io) io.emit("parentNotification", { userId: parent.id, message: parentMessage });
      });
    }
  );
}

function runCurfewCheck(io) {
  const curfewLabel = formatClockTime(CURFEW_HOUR, CURFEW_MINUTE);

  getStudentsOutsideCurfew((err, students) => {
    if (err) {
      console.error("Curfew check failed:", err.message);
      return;
    }

    if (students.length === 0) {
      console.log(`[Curfew ${curfewLabel}] All students are inside hostel.`);
      return;
    }

    console.log(`[Curfew ${curfewLabel}] ${students.length} student(s) still outside.`);

    students.forEach((student) => {
      alreadyAlertedToday(student.student_id, (checkErr, alerted) => {
        if (checkErr) {
          console.error("Curfew alert check error:", checkErr.message);
          return;
        }

        if (alerted) return;

        notifyCurfewViolation(io, student, curfewLabel);

        recordCurfewAlert(student.student_id, student.location_log_id, (recordErr) => {
          if (recordErr && recordErr.code !== "ER_DUP_ENTRY") {
            console.error("Curfew alert record error:", recordErr.message);
          }
        });
      });
    });
  });
}

function startCurfewCron(io) {
  const cronExpression = `${CURFEW_MINUTE} ${CURFEW_HOUR} * * *`;

  if (!cron.validate(cronExpression)) {
    console.error(`Invalid curfew cron expression: ${cronExpression}`);
    return null;
  }

  const task = cron.schedule(
    cronExpression,
    () => runCurfewCheck(io),
    { timezone: TIMEZONE }
  );

  console.log(
    `Curfew cron scheduled at ${String(CURFEW_HOUR).padStart(2, "0")}:${String(CURFEW_MINUTE).padStart(2, "0")} (${TIMEZONE})`
  );

  return task;
}

module.exports = { startCurfewCron, runCurfewCheck };