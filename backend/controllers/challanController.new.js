const db = require("../config/db");
const { sendNotification } = require("./notificationController");

const notifyStudentAndParent = (studentId, title, message, type = "system") => {
  db.query(
    `SELECT s.user_id AS student_user_id, s.email AS student_email FROM students s WHERE s.id = ?`,
    [studentId],
    (err, rows) => {
      if (err || !rows.length) return;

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

exports.uploadChallan = (req, res) => {
  const { fee_id } = req.body;

  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  if (!fee_id) {
    return res.status(400).json({ message: "fee_id missing" });
  }

  const challan_url = `/uploads/${req.file.filename}`;

  db.query(`SELECT student_id FROM fees WHERE id = ?`, [fee_id], (err, result) => {
    if (err) return res.status(500).json(err);
    if (!result.length) return res.status(404).json({ message: "Fee record not found" });

    const student_id = result[0].student_id;
    const existingSql = `SELECT id FROM fee_challans WHERE fee_id = ? LIMIT 1`;

    db.query(existingSql, [fee_id], (existingErr, existingRows) => {
      if (existingErr) return res.status(500).json(existingErr);

      const statusValue = "Pending Verification";

      if (existingRows.length) {
        const updateSql = `UPDATE fee_challans SET challan_url = ?, status = ? WHERE id = ?`;
        db.query(updateSql, [challan_url, statusValue, existingRows[0].id], (updateErr) => {
          if (updateErr) return res.status(500).json(updateErr);
          notifyStudentAndParent(student_id, "Payment Proof Uploaded", "Your payment proof has been uploaded and is awaiting verification.", "system");
          res.json({ message: "Challan updated successfully", challan_url });
        });
        return;
      }

      const insertSql = `INSERT INTO fee_challans (student_id, fee_id, challan_url, status) VALUES (?, ?, ?, ?)`;
      db.query(insertSql, [student_id, fee_id, challan_url, statusValue], (insertErr) => {
        if (insertErr) return res.status(500).json(insertErr);
        sendNotification(null, "admin", "Challan Uploaded", "A student has uploaded a fee challan for verification", "system");
        const io = req.app.get("io");
        if (io) io.emit("adminNotification", { message: "New challan uploaded for verification" });
        notifyStudentAndParent(student_id, "Payment Proof Uploaded", "Your payment proof has been uploaded and is awaiting verification.", "system");
        res.json({ message: "Challan uploaded successfully", challan_url });
      });
    });
  });
};

exports.getAllChallans = (req, res) => {
  const sql = `
    SELECT fee_challans.*, students.name, students.roll_no, students.email, fees.amount, fees.due_date,
      DATE_FORMAT(fees.due_date, '%M %Y') AS month_label, fees.status AS fee_status
    FROM fee_challans
    JOIN students ON fee_challans.student_id = students.id
    JOIN fees ON fee_challans.fee_id = fees.id
    ORDER BY fee_challans.id DESC
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
};

exports.getMyChallan = (req, res) => {
  if (req.user.role !== "student") return res.status(403).json({ message: "Students only" });

  const studentSql = `SELECT id FROM students WHERE user_id = ?`;

  db.query(studentSql, [req.user.id], (err, studentRows) => {
    if (err) return res.status(500).json(err);
    if (studentRows.length === 0) return res.status(404).json({ message: "Student profile not found" });

    const student_id = studentRows[0].id;
    const challanSql = `
      SELECT fee_challans.*, fees.amount, fees.due_date, DATE_FORMAT(fees.due_date, '%M %Y') AS month_label, fees.status AS fee_status
      FROM fee_challans
      JOIN fees ON fee_challans.fee_id = fees.id
      WHERE fee_challans.student_id = ?
      ORDER BY fee_challans.id DESC
    `;

    db.query(challanSql, [student_id], (challengeErr, result) => {
      if (challengeErr) return res.status(500).json(challengeErr);
      res.json(result);
    });
  });
};

exports.updateChallanStatus = (req, res) => {
  const { status } = req.body;
  const challan_id = req.params.id;

  const allowed = ["Unpaid", "Paid", "Rejected", "Verified", "Pending Verification"];
  const normalizedStatus = status === "Paid" || status === "Verified" ? "Verified" : status === "Rejected" ? "Rejected" : "Pending Verification";
  const feeStatus = normalizedStatus === "Verified" ? "Paid" : "Unpaid";

  if (!allowed.includes(status) && !allowed.includes(normalizedStatus)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  db.query(`UPDATE fee_challans SET status = ? WHERE id = ?`, [normalizedStatus, challan_id], (err) => {
    if (err) return res.status(500).json(err);

    db.query(
      `SELECT s.user_id, s.email FROM fee_challans fc JOIN students s ON fc.student_id = s.id WHERE fc.id = ?`,
      [challan_id],
      (rowsErr, rows) => {
        if (rowsErr) return console.error(rowsErr);
        if (rows.length) {
          const user_id = rows[0].user_id;
          const studentEmail = rows[0].email;
          const title = normalizedStatus === "Verified" ? "Fee Payment Verified" : "Fee Payment Rejected";
          const message = normalizedStatus === "Verified"
            ? "Your fee payment has been verified."
            : "Your payment has been rejected. Please upload a valid payment proof.";

          sendNotification(user_id, "student", title, message, "system");
          if (studentEmail) {
            db.query(
              `SELECT id FROM users WHERE role = 'parent' AND LOWER(TRIM(COALESCE(student_email, ''))) = LOWER(TRIM(?)) LIMIT 1`,
              [studentEmail],
              (parentErr, parentRows) => {
                if (!parentErr && parentRows.length) {
                  sendNotification(parentRows[0].id, "parent", title, message, "system");
                }
              }
            );
          }

          const io = req.app.get("io");
          if (io) io.emit("notification", { user_id, message });
        }
      }
    );

    db.query(`UPDATE fees SET status = ? WHERE id = (SELECT fee_id FROM fee_challans WHERE id = ?)`, [feeStatus, challan_id], (feeErr) => {
      if (feeErr) return res.status(500).json(feeErr);
      res.json({ message: normalizedStatus === "Verified" ? "Challan verified and fee marked as Paid" : "Challan status updated" });
    });
  });
};
