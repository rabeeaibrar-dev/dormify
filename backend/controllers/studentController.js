const db = require("../config/db");

const bcrypt = require("bcryptjs");

const { sendNotification } = require("./notificationController");

const generateUniqueRollNo = (callback) => {
  const formatRoll = (num) => `REG-${num.toString().padStart(2, "0")}`;
  const tryGenerate = (attempt = 0) => {
    const number = Math.min(99, Math.max(1, Math.floor(Math.random() * 99) + 1));
    let rollNo = formatRoll(number);

    // After 100 attempts, fall back to a slightly longer serial to avoid infinite loops.
    if (attempt >= 100) {
      rollNo = `REG-${(Math.floor(Math.random() * 900) + 100).toString()}`;
    }

    db.query("SELECT id FROM students WHERE roll_no = ?", [rollNo], (err, rows) => {
      if (err) return callback(err);
      if (rows.length > 0) return tryGenerate(attempt + 1);
      callback(null, rollNo);
    });
  };
  tryGenerate();
};

// GET approved students only (for manage students page)

const getStudents = (req, res) => {

  const sql = `

    SELECT s.*,
           (
             SELECT r.room_no
             FROM room_allocations ra
             JOIN rooms r ON r.id = ra.room_id
             WHERE ra.student_id = s.id
             ORDER BY ra.allocated_at DESC
             LIMIT 1
           ) AS current_room,
           EXISTS(
             SELECT 1 FROM users pu
             WHERE pu.role = 'parent'
               AND pu.approval_status = 'approved'
               AND pu.is_verified = 1
               AND LOWER(TRIM(pu.student_email)) = LOWER(TRIM(s.email))
           ) AS parent_linked
    FROM students s

    LEFT JOIN users u ON s.user_id = u.id

    WHERE u.id IS NULL OR u.approval_status = 'approved'

    ORDER BY s.created_at ASC, s.id ASC

  `;



  db.query(sql, (err, results) => {

    if (err) return res.status(500).json({ message: "Database error", err });

    res.status(200).json(results);

  });

};



// GET student registrations for admin approval

const getStudentRegistrations = (req, res) => {

  if (req.user.role !== "admin") {

    return res.status(403).json({ message: "Admin only" });

  }



  const { status } = req.query;

  let sql = `

    SELECT u.id AS user_id, u.name, u.email, u.approval_status, u.created_at,

           s.id AS student_id,
           COALESCE(NULLIF(s.roll_no, ''), CONCAT('REG-', u.id)) AS roll_no,
           s.phone

    FROM users u

    LEFT JOIN students s ON s.user_id = u.id

    WHERE u.role = 'student'

      AND u.must_change_password = 0

      AND NOT EXISTS (

        SELECT 1 FROM admin a WHERE LOWER(TRIM(a.email)) = LOWER(TRIM(u.email))

      )

  `;

  const params = [];



  if (status && ["pending", "approved", "rejected"].includes(status)) {

    sql += " AND u.approval_status = ?";

    params.push(status);

  }



  sql += " ORDER BY u.created_at DESC";



  db.query(sql, params, (err, results) => {

    if (err) return res.status(500).json({ message: "Database error", err });

    res.status(200).json(results);

  });

};



// Approve or reject a student registration

const updateRegistrationStatus = (req, res) => {

  if (req.user.role !== "admin") {

    return res.status(403).json({ message: "Admin only" });

  }



  const { userId } = req.params;

  const { status } = req.body;



  if (!["approved", "rejected"].includes(status)) {

    return res.status(400).json({ message: "Status must be approved or rejected" });

  }



  db.query(

    "SELECT id, name, email, role, approval_status FROM users WHERE id = ? AND role = 'student'",

    [userId],

    (err, rows) => {

      if (err) return res.status(500).json({ message: "Database error", err });



      if (rows.length === 0) {

        return res.status(404).json({ message: "Student registration not found" });

      }



      const user = rows[0];



      if (user.approval_status !== "pending") {

        return res.status(400).json({ message: "Only pending registrations can be updated" });

      }



      const finalizeApproval = () => {
        db.query(

        "UPDATE users SET approval_status = ? WHERE id = ?",

        [status, userId],

        (updateErr) => {

          if (updateErr) return res.status(500).json({ message: "Database error", updateErr });



          const title = status === "approved" ? "Registration Approved" : "Registration Rejected";

          const message =

            status === "approved"

              ? "Your student registration has been approved. You can now login to your account."

              : "Your student registration was rejected. Please contact the hostel office.";



          sendNotification(userId, "student", title, message, "registration");



          const io = req.app.get("io");

          if (io) {

            io.emit("notification", { user_id: userId, message });

          }



          res.status(200).json({

            message: `Registration ${status} successfully`,

            user_id: userId,

            status,

          });

        }

      );
      };

      if (status === "approved") {
        db.query(
          "SELECT id, roll_no FROM students WHERE user_id = ?",
          [userId],
          (studentErr, studentRows) => {
            if (studentErr) return res.status(500).json({ message: "Database error", studentErr });

            const student = studentRows[0];
            const currentRoll = student?.roll_no || "";
            const needsRollAssignment = !currentRoll || currentRoll.startsWith("REG-");

            if (!needsRollAssignment) {
              return finalizeApproval();
            }

            generateUniqueRollNo((genErr, newRollNo) => {
              if (genErr) return res.status(500).json({ message: "Roll number generation failed", genErr });

              if (student) {
                db.query(
                  "UPDATE students SET roll_no = ? WHERE id = ?",
                  [newRollNo, student.id],
                  (rollErr) => {
                    if (rollErr) return res.status(500).json({ message: "Failed to assign roll number", rollErr });
                    finalizeApproval();
                  }
                );
              } else {
                db.query(
                  "INSERT INTO students (name, email, user_id, roll_no) VALUES (?, ?, ?, ?)",
                  [user.name, user.email, userId, newRollNo],
                  (rollErr) => {
                    if (rollErr) return res.status(500).json({ message: "Failed to assign roll number", rollErr });
                    finalizeApproval();
                  }
                );
              }
            });
          }
        );
      } else {
        finalizeApproval();
      }

    }

  );

};



// POST add student — admin-created students are auto-approved

const addStudent = (req, res) => {

  const { name, roll_no, phone, email } = req.body;



  if (!name || !roll_no || !email) {

    return res.status(400).json({ message: "Name, Roll No and Email are required" });

  }



  db.query("SELECT id FROM users WHERE email = ?", [email], (err, existing) => {

    if (err) return res.status(500).json({ message: "Database error", err });



    if (existing.length > 0) {

      return res.status(400).json({ message: "Email already exists" });

    }



    const defaultPassword = roll_no;

    bcrypt.hash(defaultPassword, 10, (err, hash) => {

      if (err) return res.status(500).json({ message: "Hashing error", err });



      const userSql = `

        INSERT INTO users (name, email, password, role, is_verified, approval_status, must_change_password)

        VALUES (?, ?, ?, 'student', 1, 'approved', 1)

      `;



      db.query(userSql, [name, email, hash], (err, userResult) => {

        if (err) return res.status(500).json({ message: "User insert error", err });



        const user_id = userResult.insertId;



        const studentSql = `INSERT INTO students (name, roll_no, phone, email, user_id) VALUES (?, ?, ?, ?, ?)`;



        db.query(studentSql, [name, roll_no, phone, email, user_id], (err, studentResult) => {

          if (err) return res.status(500).json({ message: "Student insert error", err });



          res.status(201).json({

            message: "Student added successfully",

            id: studentResult.insertId,

            loginInfo: {

              email: email,

              defaultPassword: roll_no,

            },

          });

        });

      });

    });

  });

};



// PUT update student

const updateStudent = (req, res) => {

  const { id } = req.params;

  const { name, roll_no, phone, email } = req.body;



  if (!name || !roll_no) {

    return res.status(400).json({ message: "Name and Roll No are required" });

  }



  const studentSql = `UPDATE students SET name=?, roll_no=?, phone=?, email=? WHERE id=?`;



  db.query(studentSql, [name, roll_no, phone, email, id], (err) => {

    if (err) return res.status(500).json({ message: "Database error", err });



    const userSql = `UPDATE users SET name=?, email=? WHERE id=(SELECT user_id FROM students WHERE id=?)`;



    db.query(userSql, [name, email, id], (err) => {

      if (err) return res.status(500).json({ message: "User update error", err });



      res.status(200).json({ message: "Student updated successfully" });

    });

  });

};



// DELETE student

const deleteStudent = (req, res) => {

  const { id } = req.params;



  db.query("SELECT user_id FROM students WHERE id=?", [id], (err, rows) => {

    if (err) return res.status(500).json({ message: "Database error", err });



    if (rows.length === 0) {

      return res.status(404).json({ message: "Student not found" });

    }



    const user_id = rows[0].user_id;



    db.query("DELETE FROM students WHERE id=?", [id], (err) => {

      if (err) return res.status(500).json({ message: "Student delete error", err });



      if (user_id) {

        db.query("DELETE FROM users WHERE id=?", [user_id], (err) => {

          if (err) return res.status(500).json({ message: "User delete error", err });

          res.status(200).json({ message: "Student deleted successfully" });

        });

      } else {

        res.status(200).json({ message: "Student deleted successfully" });

      }

    });

  });

};



module.exports = {

  getStudents,

  getStudentRegistrations,

  updateRegistrationStatus,

  addStudent,

  updateStudent,

  deleteStudent,

};

