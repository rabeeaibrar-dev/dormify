const db = require("../config/db");
const { sendNotification } = require("./notificationController");

// ======================
// ADD COMPLAINT
// ======================
exports.addComplaint = (req, res) => {
  console.log("ADD COMPLAINT BODY:", req.body);

  const { title, type, description } = req.body;
  const user_id = req.user.id;

  if (!title || !type || !description) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  // Step 1: student_id fetch karo
  db.query(`SELECT id FROM students WHERE user_id = ?`, [user_id], (err, rows) => {
    if (err) return res.status(500).json(err);
    if (rows.length === 0) return res.status(404).json({ message: "Student profile not found" });

    const student_id = rows[0].id;

    // Step 2: room_id fetch karo
    db.query(
      `SELECT room_id FROM room_allocations WHERE student_id = ? LIMIT 1`,
      [student_id],
      (err, roomRows) => {
        if (err) return res.status(500).json(err);
        if (roomRows.length === 0) return res.status(404).json({ message: "No room assigned to this student" });

        const room_id = roomRows[0].room_id;

        // Step 3: room_no fetch karo
        db.query(`SELECT room_no FROM rooms WHERE id = ? LIMIT 1`, [room_id], (err, rRows) => {
          if (err) return res.status(500).json(err);
          if (rRows.length === 0) return res.status(404).json({ message: "Room not found" });

          const room_no = rRows[0].room_no;

          // Step 4: complaint insert karo
          const sql = `
            INSERT INTO complaints (student_id, room_no, title, type, description, status, created_at)
            VALUES (?, ?, ?, ?, ?, 'Pending', NOW())
          `;

          db.query(sql, [student_id, room_no, title, type, description], (err, result) => {
            if (err) {
              console.log("DB ERROR:", err);
              return res.status(500).json(err);
            }

            // ✅ Admin ko notification bhejo
            sendNotification(null, "admin", "New Complaint", `Student submitted: ${title}`, "system");

            // ✅ Socket emit
            const io = req.app.get("io");
            if (io) io.emit("adminNotification", { message: `New complaint: ${title}` });

            res.json({ message: "Complaint added successfully", id: result.insertId });
          });
        });
      }
    );
  });
};

// ======================
// GET ALL COMPLAINTS
// ======================
exports.getComplaints = (req, res) => {
  const { role, id } = req.user;

  if (role === "admin") {
    db.query(`SELECT * FROM complaints ORDER BY created_at DESC`, [], (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    });
  } else {
    db.query(`SELECT id FROM students WHERE user_id = ?`, [id], (err, rows) => {
      if (err) return res.status(500).json(err);
      if (rows.length === 0) return res.status(404).json({ message: "Student profile not found" });

      const student_id = rows[0].id;

      db.query(
        `SELECT * FROM complaints WHERE student_id = ? ORDER BY created_at DESC`,
        [student_id],
        (err, result) => {
          if (err) return res.status(500).json(err);
          res.json(result);
        }
      );
    });
  }
};

// ======================
// UPDATE COMPLAINT
// ======================
exports.updateComplaint = (req, res) => {
  const { id } = req.params;
  const { status, assigned_to } = req.body;

  db.query(`UPDATE complaints SET status=?, assigned_to=? WHERE id=?`, [status, assigned_to, id], (err) => {
    if (err) return res.status(500).json(err);

    // Student ka user_id fetch karo
    db.query(
      `SELECT s.user_id FROM complaints c JOIN students s ON c.student_id = s.id WHERE c.id = ?`,
      [id],
      (err, rows) => {
        if (err) return console.error(err);

        if (rows.length > 0) {
          const user_id = rows[0].user_id;

          // ✅ Student ko notification bhejo
          sendNotification(user_id, "student", "Complaint Update", `Your complaint is now ${status}`, "system");

          // ✅ Socket emit
          const io = req.app.get("io");
          if (io) io.emit("notification", { user_id, message: `Your complaint is now ${status}` });
        }
      }
    );

    res.json({ message: "Complaint updated successfully" });
  });
};