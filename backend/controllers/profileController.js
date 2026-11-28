const db = require("../config/db");
const path = require("path");
const fs = require("fs");

const profilesDir = path.join(__dirname, "../private/profiles");

// GET /api/profile/me
exports.getMyProfile = (req, res) => {
  const userId = req.user.id;
  const role = req.user.role;

  if (role === "student") {
    const sql = `
      SELECT u.id, u.name, u.email, u.role, u.profile_picture,
             COALESCE(NULLIF(s.phone, ''), u.phone, '') AS phone,
             COALESCE(s.roll_no, '') AS roll_no,
             COALESCE(s.guardian_name, '') AS guardian_name,
             COALESCE(s.guardian_address, '') AS guardian_address,
             s.id AS student_id
      FROM users u
      LEFT JOIN students s ON s.user_id = u.id
         OR (s.user_id IS NULL AND LOWER(TRIM(s.email)) = LOWER(TRIM(u.email)))
      WHERE u.id = ?
      LIMIT 1
    `;

    db.query(sql, [userId], (err, rows) => {
      if (err) return res.status(500).json({ message: "Database error" });
      if (rows.length === 0) return res.status(404).json({ message: "Profile not found" });

      res.json({ success: true, profile: rows[0] });
    });
    return;
  }

  if (role === "parent") {
    const sql = `
      SELECT id, name, email, role, profile_picture, student_email,
             COALESCE(phone, '') AS phone
      FROM users WHERE id = ?
    `;

    db.query(sql, [userId], (err, rows) => {
      if (err) return res.status(500).json({ message: "Database error" });
      if (rows.length === 0) return res.status(404).json({ message: "Profile not found" });

      res.json({ success: true, profile: rows[0] });
    });
    return;
  }

  res.status(403).json({ message: "Only student or parent can access profile" });
};

// POST /api/profile/upload-picture
exports.uploadProfilePicture = (req, res) => {
  const role = req.user.role;

  if (role !== "student" && role !== "parent") {
    return res.status(403).json({ message: "Only student or parent can upload picture" });
  }

  if (!req.file) {
    return res.status(400).json({ message: "No image file uploaded" });
  }

  const userId = req.user.id;
  const newFileName = req.file.filename;

  db.query("SELECT profile_picture FROM users WHERE id = ?", [userId], (err, rows) => {
    if (err) return res.status(500).json({ message: "Database error" });

    const oldPicture = rows[0]?.profile_picture;

    db.query(
      "UPDATE users SET profile_picture = ? WHERE id = ?",
      [newFileName, userId],
      (err) => {
        if (err) return res.status(500).json({ message: "Database error" });

        // Delete old picture file
        if (oldPicture) {
          const oldPath = path.join(profilesDir, oldPicture);
          if (fs.existsSync(oldPath)) {
            fs.unlinkSync(oldPath);
          }
        }

        res.json({
          success: true,
          message: "Profile picture uploaded successfully",
          profile_picture: newFileName,
        });
      }
    );
  });
};

// GET /api/profile/picture — only logged-in user can see their own picture
exports.getMyProfilePicture = (req, res) => {
  const role = req.user.role;

  if (role !== "student" && role !== "parent") {
    return res.status(403).json({ message: "Access denied" });
  }

  db.query(
    "SELECT profile_picture FROM users WHERE id = ?",
    [req.user.id],
    (err, rows) => {
      if (err) return res.status(500).json({ message: "Database error" });

      const fileName = rows[0]?.profile_picture;

      if (!fileName) {
        return res.status(404).json({ message: "No profile picture" });
      }

      const filePath = path.join(profilesDir, fileName);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "Picture file not found" });
      }

      res.sendFile(filePath);
    }
  );
};

// PUT /api/profile/me — save profile details
exports.updateMyProfile = (req, res) => {
  const userId = req.user.id;
  const role = req.user.role;
  const { name, phone, guardian_name, guardian_address, student_email } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ message: "Name is required" });
  }

  if (role === "student") {
    db.query(
      "UPDATE users SET name = ?, phone = ? WHERE id = ?",
      [name.trim(), phone || "", userId],
      (err) => {
        if (err) return res.status(500).json({ message: "Database error" });

        const updateStudent = `
          UPDATE students SET name = ?, phone = ?, guardian_name = ?, guardian_address = ?
          WHERE user_id = ? OR LOWER(TRIM(email)) = (
            SELECT LOWER(TRIM(email)) FROM users WHERE id = ?
          )
        `;

        db.query(
          updateStudent,
          [name.trim(), phone || "", guardian_name || "", guardian_address || "", userId, userId],
          (err, result) => {
            if (err) return res.status(500).json({ message: "Database error" });

            if (result.affectedRows === 0) {
              const insertStudent = `
                INSERT INTO students (name, phone, email, user_id, guardian_name, guardian_address)
                SELECT ?, ?, email, id, ?, ? FROM users WHERE id = ?
              `;
              db.query(
                insertStudent,
                [name.trim(), phone || "", guardian_name || "", guardian_address || "", userId],
                (err) => {
                  if (err) return res.status(500).json({ message: "Database error" });

                  const io = req.app.get("io");
                  if (io) {
                    io.emit("studentProfileUpdated", {
                      userId,
                      message: "Guardian information was updated",
                    });
                  }

                  res.json({ success: true, message: "Profile updated" });
                }
              );
              return;
            }

            const io = req.app.get("io");
            if (io) {
              io.emit("studentProfileUpdated", {
                userId,
                message: "Guardian information was updated",
              });
            }

            res.json({ success: true, message: "Profile updated" });
          }
        );
      }
    );
    return;
  }

  if (role === "parent") {
    db.query(
      "UPDATE users SET name = ?, phone = ?, student_email = ? WHERE id = ?",
      [name.trim(), phone || "", student_email || null, userId],
      (err) => {
        if (err) return res.status(500).json({ message: "Database error" });

        const io = req.app.get("io");
        if (io) {
          io.emit("studentProfileUpdated", {
            userId,
            message: "Parent profile updated",
          });
        }

        res.json({ success: true, message: "Profile updated" });
      }
    );
    return;
  }

  res.status(403).json({ message: "Only student or parent can update profile" });
};
