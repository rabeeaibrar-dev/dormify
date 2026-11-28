const cron = require("node-cron");
const db = require("../config/db");
const { sendNotification } = require("../controllers/notificationController");

const REMINDER_HOUR = Number(process.env.DAILY_ATTENDANCE_REMINDER_HOUR) || 18;
const REMINDER_MINUTE = Number(process.env.DAILY_ATTENDANCE_REMINDER_MINUTE) || 0;
const TIMEZONE = process.env.TIMEZONE || "Asia/Karachi";

const EXTRA_STUDENT_REMINDER_SCHEDULES = [
  { hour: 10, minute: 0 },
  { hour: 14, minute: 30 },
  { hour: 17, minute: 0 },
];

function getStudentsWithoutDailyAttendance(callback) {
  const sql = `
    SELECT
      s.id AS student_id,
      s.name AS student_name,
      s.email AS student_email,
      s.user_id AS student_user_id
    FROM students s
    LEFT JOIN users u ON s.user_id = u.id
    LEFT JOIN daily_attendance da
      ON da.student_id = s.id AND da.attendance_date = CURDATE()
    WHERE da.id IS NULL
      AND DATE(s.created_at) <= CURDATE()
      AND (u.id IS NULL OR u.approval_status = 'approved')
    ORDER BY s.name ASC
  `;

  db.query(sql, (err, rows) => {
    if (err) {
      console.error("[Daily Reminder Cron] Error fetching students without daily attendance:", err.message);
      return callback(err);
    }
    console.log(`[Daily Reminder ${new Date().toLocaleTimeString('en-PK')}] Found ${rows.length} student(s) without attendance`);
    callback(null, rows);
  });
}

function alreadyRemindedToday(studentId, callback) {
  db.query(
    "SELECT id FROM daily_attendance_reminders WHERE student_id = ? AND reminder_date = CURDATE() LIMIT 1",
    [studentId],
    (err, rows) => {
      if (err) return callback(err);
      callback(null, rows.length > 0);
    }
  );
}

function recordDailyAttendanceReminder(studentId, callback) {
  db.query(
    "INSERT INTO daily_attendance_reminders (student_id, reminder_date) VALUES (?, CURDATE())",
    [studentId],
    (err) => callback(err)
  );
}

function sendDailyAttendanceReminder(io, student, callback) {
  const adminTitle = "Daily Attendance Reminder - Last Chance";
  const adminMessage = `${student.student_name} has not yet marked attendance. Last chance until 11:59 PM.`;
  sendNotification(null, "admin", adminTitle, adminMessage, "attendance");
  if (io) {
    io.emit("adminNotification", { message: adminMessage });
  }

  if (student.student_user_id) {
    const studentTitle = "Attendance Reminder";
    const studentMessage = "You haven't marked attendance yet. Mark your attendance by 11:59 PM.";
    sendNotification(student.student_user_id, "student", studentTitle, studentMessage, "attendance");
    if (io) {
      io.emit("studentNotification", { userId: student.student_user_id, message: studentMessage });
    }
  }

  const parentTitle = "Child Attendance Reminder";
  const parentMessage = `${student.student_name} has not yet marked attendance. Last chance until 11:59 PM.`;

  db.query(
    `SELECT id FROM users WHERE role = 'parent' AND LOWER(TRIM(student_email)) = LOWER(TRIM(?))`,
    [student.student_email],
    (err, parents) => {
      if (err) {
        console.error("Daily attendance alert parent lookup error:", err.message);
        return callback(null);
      }

      if (!parents || parents.length === 0) {
        console.log(`[Daily Reminder] No parents found for student ${student.student_id}`);
        return callback(null);
      }

      console.log(`[Daily Reminder] Found ${parents.length} parent(s) for student ${student.student_id}`);
      
      parents.forEach((parent) => {
        sendNotification(parent.id, "parent", parentTitle, parentMessage, "attendance");
        if (io) {
          io.emit("parentNotification", { userId: parent.id, message: parentMessage });
        }
      });

      callback(null);
    }
  );
}

function sendStudentAttendanceReminder(io, student, callback) {
  if (!student.student_user_id) return callback(null);

  const studentTitle = "Attendance Reminder";
  const studentMessage = "Reminder: Please mark your daily attendance before 6:00 PM.";

  sendNotification(student.student_user_id, "student", studentTitle, studentMessage, "attendance");
  if (io) {
    io.emit("studentNotification", { userId: student.student_user_id, message: studentMessage });
  }

  callback(null);
}

function runStudentAttendanceReminder(io) {
  getStudentsWithoutDailyAttendance((err, students) => {
    if (err) {
      console.error("Student attendance reminder check failed:", err.message);
      return;
    }

    if (students.length === 0) {
      console.log(`[Student Attendance Reminder] All students have marked attendance today.`);
      return;
    }

    console.log(
      `[Student Attendance Reminder] ${students.length} student(s) without attendance. Sending reminder.`
    );

    students.forEach((student) => {
      sendStudentAttendanceReminder(io, student, (notifyErr) => {
        if (notifyErr) {
          console.error("Student attendance reminder error:", notifyErr.message);
        }
      });
    });
  });
}

function runDailyAttendanceReminder(io) {
  const reminderLabel = `${String(REMINDER_HOUR).padStart(2, "0")}:${String(REMINDER_MINUTE).padStart(2, "0")}`;

  getStudentsWithoutDailyAttendance((err, students) => {
    if (err) {
      console.error("Daily attendance reminder check failed:", err.message);
      return;
    }

    if (students.length === 0) {
      console.log(`[Daily Attendance ${reminderLabel}] All students have marked attendance today.`);
      return;
    }

    console.log(
      `[Daily Attendance ${reminderLabel}] ${students.length} student(s) without daily attendance.`
    );

    students.forEach((student) => {
      alreadyRemindedToday(student.student_id, (checkErr, reminded) => {
        if (checkErr) {
          console.error("Daily attendance reminder check error:", checkErr.message);
          return;
        }

        if (reminded) return;

        sendDailyAttendanceReminder(io, student, (notifyErr) => {
          if (notifyErr) {
            console.error("Daily attendance reminder error:", notifyErr.message);
            return;
          }

          recordDailyAttendanceReminder(student.student_id, (recordErr) => {
            if (recordErr && recordErr.code !== "ER_DUP_ENTRY") {
              console.error("Daily attendance reminder record error:", recordErr.message);
            }
          });
        });
      });
    });
  });
}

function startDailyAttendanceReminderCron(io) {
  const cronExpression = `${REMINDER_MINUTE} ${REMINDER_HOUR} * * *`;

  if (!cron.validate(cronExpression)) {
    console.error(`Invalid daily attendance reminder cron expression: ${cronExpression}`);
    return null;
  }

  const task = cron.schedule(
    cronExpression,
    () => runDailyAttendanceReminder(io),
    { timezone: TIMEZONE }
  );

  console.log(
    `Daily attendance reminder cron scheduled at ${String(REMINDER_HOUR).padStart(2, "0")}:${String(REMINDER_MINUTE).padStart(2, "0")} (${TIMEZONE})`
  );

  return task;
}

function startStudentAttendanceReminderCrons(io) {
  EXTRA_STUDENT_REMINDER_SCHEDULES.forEach(({ hour, minute }) => {
    const cronExpression = `${minute} ${hour} * * *`;

    if (!cron.validate(cronExpression)) {
      console.error(`Invalid student attendance reminder cron expression: ${cronExpression}`);
      return;
    }

    cron.schedule(
      cronExpression,
      () => runStudentAttendanceReminder(io),
      { timezone: TIMEZONE }
    );

    console.log(`Student attendance reminder cron scheduled at ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} (${TIMEZONE})`);
  });
}

module.exports = { startDailyAttendanceReminderCron, startStudentAttendanceReminderCrons, runDailyAttendanceReminder };
