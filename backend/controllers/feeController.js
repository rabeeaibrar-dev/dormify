const db = require("../config/db");
const { sendNotification } = require("./notificationController");
const { calculateDueDate, calculateFeeAmount, LATE_FINE_AMOUNT } = require("../utils/feeLogic");

const formatDateValue = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const notifyStudentAndParent = (studentId, title, message, type = "system") => {
  db.query(
    `SELECT s.user_id AS student_user_id, s.email AS student_email FROM students s WHERE s.id = ?`,
    [studentId],
    (err, rows) => {
      if (err) return;
      if (!rows.length) return;

      const studentUserId = rows[0].student_user_id;
      const studentEmail = rows[0].student_email;

      if (studentUserId) {
        sendNotification(studentUserId, "student", title, message, type);
      }

      if (studentEmail) {
        db.query(
          `SELECT id FROM users WHERE role = 'parent' AND LOWER(TRIM(COALESCE(student_email, ''))) = LOWER(TRIM(?)) LIMIT 1`,
          [studentEmail],
          (parentErr, parentRows) => {
            if (!parentErr && parentRows.length) {
              sendNotification(parentRows[0].id, "parent", title, message, type);
            }
          }
        );
      }
    }
  );
};

const getDefaultFeeAmount = (callback) => {
  db.query(
    `SELECT amount FROM fees ORDER BY due_date DESC, id DESC LIMIT 1`,
    (err, rows) => {
      if (err) return callback(err);
      if (rows.length) return callback(null, Number(rows[0].amount || 0));
      callback(null, Number(process.env.HOSTEL_FEE_AMOUNT || 0));
    }
  );
};

// ==========================
// GET ALL FEES
// ==========================
exports.getFees = (req, res) => {
  const sql = `
    SELECT 
      fees.*, 
      students.name, 
      students.roll_no,
      DATE_FORMAT(fees.due_date, '%M %Y') AS month_label
    FROM fees
    JOIN students ON fees.student_id = students.id
    ORDER BY fees.id DESC
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
};

// ==========================
// GET FEES FOR PARENT'S LINKED CHILD
// ==========================
exports.getChildFeesForParent = (req, res) => {
  if (req.user.role !== "parent") {
    return res.status(403).json({ message: "Parents only" });
  }

  const sql = `
    SELECT f.*, DATE_FORMAT(f.due_date, '%M %Y') AS month_label
    FROM fees f
    INNER JOIN students s ON f.student_id = s.id
    INNER JOIN users u ON u.id = ?
      AND u.role = 'parent'
      AND LOWER(TRIM(COALESCE(s.email, ''))) = LOWER(TRIM(COALESCE(u.student_email, '')))
    ORDER BY f.due_date DESC
  `;

  db.query(sql, [req.user.id], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
};

// ==========================
// GET FEES BY STUDENT (Student portal)
// ==========================
exports.getFeesByStudent = (req, res) => {
  const sql = `
    SELECT 
      fees.*,
      DATE_FORMAT(fees.due_date, '%M %Y') AS month_label,
      fee_challans.challan_url,
      fee_challans.status AS challan_status
    FROM fees
    LEFT JOIN fee_challans ON fee_challans.fee_id = fees.id
    WHERE fees.student_id = ?
    ORDER BY fees.id DESC
  `;

  db.query(sql, [req.params.studentId], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
};

// ==========================
// GET MY FEES (Logged-in student)
// ==========================
exports.getMyFees = (req, res) => {
  if (req.user.role !== "student") {
    return res.status(403).json({ message: "Students only" });
  }

  const studentSql = `
    SELECT id FROM students WHERE user_id = ?
  `;

  db.query(studentSql, [req.user.id], (err, studentRows) => {
    if (err) return res.status(500).json(err);

    if (studentRows.length === 0) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    const student_id = studentRows[0].id;

    const feesSql = `
      SELECT 
        fees.*,
        DATE_FORMAT(fees.due_date, '%M %Y') AS month_label,
        fee_challans.id AS challan_id,
        fee_challans.challan_url,
        fee_challans.status AS challan_status
      FROM fees
      LEFT JOIN fee_challans ON fee_challans.fee_id = fees.id
      WHERE fees.student_id = ?
      ORDER BY fees.due_date DESC
    `;

    db.query(feesSql, [student_id], (err, result) => {
      if (err) return res.status(500).json(err);

      const paymentInstructions = process.env.HOSTEL_PAYMENT_INSTRUCTIONS || "Please transfer the fee to the hostel bank account and upload the payment proof for verification.";
      const bankAccountNumber = process.env.HOSTEL_BANK_ACCOUNT || "Please contact the hostel administration";

      result.forEach((row) => {
        row.payment_instructions = paymentInstructions;
        row.bank_account_number = bankAccountNumber;
        row.verification_status = row.challan_status || "Pending Verification";
      });

      res.json(result);
    });
  });
};

// ==========================
// GENERATE MONTHLY FEES
// ==========================
exports.generateFees = (req, res) => {
  const { month, year, generationDate } = req.body || {};
  const today = generationDate ? new Date(generationDate) : new Date();
  const targetMonth = Number(month || today.getMonth() + 1);
  const targetYear = Number(year || today.getFullYear());
  const dueDateValue = calculateDueDate(today);
  const targetDueDate = formatDateValue(dueDateValue);

  db.query("SELECT id FROM students", (err, students) => {
    if (err) return res.status(500).json(err);

    if (!students.length) {
      return res.json({ message: "No students found" });
    }

    const promises = students.map((student) => {
      return new Promise((resolve, reject) => {
        const checkSql = `
          SELECT id FROM fees
          WHERE student_id = ?
            AND MONTH(due_date) = ?
            AND YEAR(due_date) = ?
          LIMIT 1
        `;

        db.query(checkSql, [student.id, targetMonth, targetYear], (err, existingRows) => {
          if (err) return reject(err);
          if (existingRows.length > 0) {
            return resolve({ skipped: true, student_id: student.id });
          }

          getDefaultFeeAmount((amountErr, baseAmount) => {
            if (amountErr) return reject(amountErr);

            const previousMonth = targetMonth === 1 ? 12 : targetMonth - 1;
            const previousYear = targetMonth === 1 ? targetYear - 1 : targetYear;

            const previousFeeSql = `
              SELECT amount
              FROM fees
              WHERE student_id = ?
                AND MONTH(due_date) = ?
                AND YEAR(due_date) = ?
                AND status = 'Unpaid'
              ORDER BY due_date DESC
              LIMIT 1
            `;

            db.query(previousFeeSql, [student.id, previousMonth, previousYear], (prevErr, prevRows) => {
              if (prevErr) return reject(prevErr);

              const previousUnpaidAmount = prevRows.length ? Number(prevRows[0].amount || 0) : 0;
              const includeLateFine = previousUnpaidAmount > 0;
              const totalAmount = calculateFeeAmount({
                currentAmount: baseAmount,
                previousUnpaidAmount,
                includeLateFine,
              });

              const insertSql = `
                INSERT INTO fees (student_id, amount, status, due_date)
                VALUES (?, ?, 'Unpaid', ?)
              `;

              db.query(insertSql, [student.id, totalAmount, targetDueDate], (insertErr) => {
                if (insertErr) return reject(insertErr);

                notifyStudentAndParent(
                  student.id,
                  "Fee Challan Generated",
                  "Your monthly hostel fee challan has been generated.",
                  "system"
                );

                resolve({ skipped: false, student_id: student.id, amount: totalAmount });
              });
            });
          });
        });
      });
    });

    Promise.all(promises)
      .then((results) => {
        const generatedCount = results.filter((r) => !r.skipped).length;
        const skippedCount = results.filter((r) => r.skipped).length;

        res.json({
          message: "Fee generation completed",
          generated_count: generatedCount,
          skipped_count: skippedCount,
          target_month: targetMonth,
          target_year: targetYear,
        });
      })
      .catch((err) => {
        res.status(500).json({ message: "Error generating fees", error: err });
      });
  });
};

// ==========================
// UPDATE FEE STATUS (ADMIN)
// ==========================
exports.updateFeeStatus = (req, res) => {
  const { status } = req.body;
  const fee_id = req.params.id;
  const normalizedStatus = status === "Paid" ? "Paid" : status === "Verified" ? "Paid" : "Unpaid";

  const sql = `UPDATE fees SET status = ? WHERE id = ?`;

  db.query(sql, [normalizedStatus, fee_id], (err) => {
    if (err) return res.status(500).json(err);

    db.query(
      `SELECT s.user_id, s.email FROM fees f JOIN students s ON f.student_id = s.id WHERE f.id = ?`,
      [fee_id],
      (err, rows) => {
        if (err) return console.error(err);

        if (rows.length > 0) {
          const user_id = rows[0].user_id;
          const studentEmail = rows[0].email;

          sendNotification(
            user_id,
            "student",
            "Fee Status Update",
            `Your fee status is now ${normalizedStatus}`,
            "system"
          );

          if (studentEmail) {
            db.query(
              `SELECT id FROM users WHERE role = 'parent' AND LOWER(TRIM(COALESCE(student_email, ''))) = LOWER(TRIM(?)) LIMIT 1`,
              [studentEmail],
              (parentErr, parentRows) => {
                if (!parentErr && parentRows.length) {
                  sendNotification(parentRows[0].id, "parent", "Fee Status Update", `Your child's fee status is now ${normalizedStatus}`, "system");
                }
              }
            );
          }

          const io = req.app.get("io");
          if (io) io.emit("notification", { user_id, message: `Your fee is now ${normalizedStatus}` });
        }
      }
    );

    res.json({ message: "Fee status updated successfully" });
  });
};

// ==========================
// DELETE FEE
// ==========================
exports.deleteFee = (req, res) => {
  const sql = `DELETE FROM fees WHERE id = ?`;

  db.query(sql, [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Fee deleted successfully" });
  });
};

// ==========================
// SEND OVERDUE REMINDERS
// ==========================
exports.sendOverdueFeeReminders = () => {
  const today = formatDateValue(new Date());
  const sql = `
    SELECT f.id, f.student_id, f.due_date, s.user_id, s.email
    FROM fees f
    JOIN students s ON s.id = f.student_id
    WHERE f.status = 'Unpaid' AND f.due_date < ?
  `;

  db.query(sql, [today], (err, rows) => {
    if (err) return;

    rows.forEach((row) => {
      const reminderSql = `
        SELECT id FROM notifications
        WHERE user_id = ? AND role = 'student' AND title = 'Fee Overdue Reminder' AND DATE(created_at) = CURDATE()
        LIMIT 1
      `;

      db.query(reminderSql, [row.user_id], (reminderErr, reminderRows) => {
        if (reminderErr || reminderRows.length) return;

        const message = "Your hostel fee is overdue. Please submit your payment as soon as possible.";
        sendNotification(row.user_id, "student", "Fee Overdue Reminder", message, "system");

        if (row.email) {
          db.query(
            `SELECT id FROM users WHERE role = 'parent' AND LOWER(TRIM(COALESCE(student_email, ''))) = LOWER(TRIM(?)) LIMIT 1`,
            [row.email],
            (parentErr, parentRows) => {
              if (!parentErr && parentRows.length) {
                sendNotification(parentRows[0].id, "parent", "Fee Overdue Reminder", message, "system");
              }
            }
          );
        }
      });
    });
  });
};

// ==========================
// CLEANUP UNUSED FEES
// ==========================
exports.cleanupCorruptedFees = (req, res) => {
  const sql = `
    DELETE FROM fees
    WHERE status = 'Unpaid' AND due_date < DATE_SUB(CURDATE(), INTERVAL 1 YEAR)
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json({
      message: "Unused overdue fees cleaned up",
      deleted_count: result.affectedRows || 0,
    });
  });
};
