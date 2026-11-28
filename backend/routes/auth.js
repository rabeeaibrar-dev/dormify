const express = require("express");
const router = express.Router();

const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const transporter = require("../config/mailer");
const verifyToken = require("../middleware/auth");
const { sendNotification } = require("../controllers/notificationController");

// =====================
// HELPER — OTP Generate
// =====================
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit
};

// Send OTP email after signup
const sendSignupOtp = (email, name, res) => {
  const otp = generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  const deleteOld = "DELETE FROM otp_verification WHERE email = ?";

  db.query(deleteOld, [email], (err) => {
    if (err) return res.status(500).send(err);

    const otpSql =
      "INSERT INTO otp_verification (email, otp, expires_at) VALUES (?, ?, ?)";

    db.query(otpSql, [email, otp, expiresAt], (err) => {
      if (err) return res.status(500).send(err);

      const mailOptions = {
        from: `"Dormify" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Dormify - Email Verification OTP",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 30px; border: 1px solid #f0c0d0; border-radius: 10px;">
            <h2 style="color: #c2185b;">Welcome to Dormify! 🏠</h2>
            <p>Hi <b>${name}</b>,</p>
            <p>Your OTP for email verification is:</p>
            <h1 style="color: #c2185b; letter-spacing: 8px;">${otp}</h1>
            <p>This OTP is valid for <b>10 minutes</b>.</p>
            <p>If you did not sign up, please ignore this email.</p>
            <br/>
            <p style="color: gray; font-size: 12px;">— Dormify Team</p>
          </div>
        `,
      };

      transporter.sendMail(mailOptions, (err) => {
        if (err) {
          console.error("OTP email send error:", err.message);
          return res.status(500).json({
            message: "Could not send OTP email. Please try again or use Resend OTP.",
          });
        }

        res.json({
          message: "OTP sent to your email. Please verify to complete signup.",
        });
      });
    });
  });
};

// Add student row only for student role (skip if already exists)
const addStudentForUser = (userId, name, email, callback) => {
  const checkSql = "SELECT id FROM students WHERE user_id = ? OR email = ?";

  db.query(checkSql, [userId, email], (err, rows) => {
    if (err) return callback(err);

    if (rows.length > 0) {
      return callback(null);
    }

    // roll_no is UNIQUE in DB — self-signup gets a temporary value until admin assigns one
    const tempRollNo = `REG-${userId}`;
    const insertSql =
      "INSERT INTO students (name, email, user_id, roll_no) VALUES (?, ?, ?, ?)";

    db.query(insertSql, [name, email, userId, tempRollNo], callback);
  });
};

// =====================
// SIGNUP API (OTP wala)
// =====================
router.post("/signup", (req, res) => {
  // ✅ FIX 3: student_email bhi lo request se
  const { name, email, password, role, student_email } = req.body;

  if (!role || role === "admin" || !["student", "parent"].includes(role)) {
    return res.status(403).json({ message: "Invalid role" });
  }

  const checkUser = "SELECT * FROM users WHERE email = ?";

  db.query(checkUser, [email], (err, result) => {
    if (err) return res.status(500).send(err);

    if (result.length > 0) {
      return res.json({ message: "User already exists" });
    }

    bcrypt.hash(password, 10, (err, hash) => {
      if (err) return res.status(500).send(err);

      const approvalStatus = role === "student" ? "pending" : "approved";
      const sql =
        "INSERT INTO users (name, email, password, role, is_verified, approval_status, student_email) VALUES (?, ?, ?, ?, false, ?, ?)";

      db.query(sql, [name, email, hash, role, approvalStatus, student_email || null], (err, data) => {
        if (err) return res.status(500).send(err);

        const userId = data.insertId;

        // Only student signup goes into students table
        if (role === "student") {
          addStudentForUser(userId, name, email, (err) => {
            if (err) {
              console.error("Student profile create error:", err.message);
              return res.status(500).json({ message: "Failed to create student profile. Please try again." });
            }
            sendSignupOtp(email, name, res);
          });
        } else {
          sendSignupOtp(email, name, res);
        }
      });
    });
  });
});

// =====================
// VERIFY OTP API
// =====================
router.post("/verify-otp", (req, res) => {
  const { email, otp } = req.body;

  const sql = "SELECT * FROM otp_verification WHERE email = ?";

  db.query(sql, [email], (err, result) => {
    if (err) return res.status(500).send(err);

    if (result.length === 0) {
      return res.status(400).json({ message: "OTP not found. Please signup again." });
    }

    const otpRecord = result[0];

    // Expire check
    if (new Date() > new Date(otpRecord.expires_at)) {
      return res.status(400).json({ message: "OTP expired. Please request a new one." });
    }

    // OTP match check
    if (otpRecord.otp !== otp) {
      return res.status(400).json({ message: "Invalid OTP." });
    }

    // User verify karo
    const verifyUser = "UPDATE users SET is_verified = true WHERE email = ?";

    db.query(verifyUser, [email], (err) => {
      if (err) return res.status(500).send(err);

      // Make sure student role also has a students table row
      db.query("SELECT id, name, email, role, student_email FROM users WHERE email = ?", [email], (err, users) => {
        if (err) return res.status(500).send(err);

        const finishVerify = (verifiedUser) => {
          const deleteOtp = "DELETE FROM otp_verification WHERE email = ?";

          db.query(deleteOtp, [email], (err) => {
            if (err) return res.status(500).send(err);

            if (verifiedUser?.role === "student") {
              sendNotification(
                null,
                "admin",
                "New Student Registration",
                `${verifiedUser.name} (${verifiedUser.email}) signed up and is awaiting approval.`,
                "registration"
              );
              const io = req.app.get("io");
              if (io) {
                io.emit("adminNotification", {
                  message: `New student registration: ${verifiedUser.name}`,
                });
              }
            }

            if (verifiedUser?.role === "parent" && verifiedUser?.student_email) {
              const io = req.app.get("io");
              if (io) {
                io.emit("studentProfileUpdated", {
                  message: "Parent account linked",
                });
              }
            }

            const loginHint =
              verifiedUser?.role === "student"
                ? " Your account is pending admin approval. You can login once approved."
                : " You can now login.";

            res.json({ message: `Email verified successfully!${loginHint}` });
          });
        };

        if (users.length > 0 && users[0].role === "student") {
          addStudentForUser(users[0].id, users[0].name, users[0].email, (err) => {
            if (err) return res.status(500).send(err);
            finishVerify(users[0]);
          });
        } else {
          finishVerify(users[0] || null);
        }
      });
    });
  });
});

// =====================
// RESEND OTP API
// =====================
router.post("/resend-otp", (req, res) => {
  const { email } = req.body;

  // Check karo user exist karta hai
  const checkUser = "SELECT * FROM users WHERE email = ?";

  db.query(checkUser, [email], (err, result) => {
    if (err) return res.status(500).send(err);

    if (result.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    const user = result[0];

    if (user.is_verified) {
      return res.status(400).json({ message: "Email already verified." });
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const deleteOld = "DELETE FROM otp_verification WHERE email = ?";

    db.query(deleteOld, [email], (err) => {
      if (err) return res.status(500).send(err);

      const otpSql =
        "INSERT INTO otp_verification (email, otp, expires_at) VALUES (?, ?, ?)";

      db.query(otpSql, [email, otp, expiresAt], (err) => {
        if (err) return res.status(500).send(err);

        const mailOptions = {
          from: `"Dormify" <${process.env.EMAIL_USER}>`,
          to: email,
          subject: "Dormify - Resend OTP",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 30px; border: 1px solid #f0c0d0; border-radius: 10px;">
              <h2 style="color: #c2185b;">Dormify OTP 🏠</h2>
              <p>Your new OTP is:</p>
              <h1 style="color: #c2185b; letter-spacing: 8px;">${otp}</h1>
              <p>Valid for <b>10 minutes</b>.</p>
              <br/>
              <p style="color: gray; font-size: 12px;">— Dormify Team</p>
            </div>
          `,
        };

        transporter.sendMail(mailOptions, (err) => {
          if (err) return res.status(500).json({ message: "Email send failed" });

          res.json({ message: "New OTP sent to your email." });
        });
      });
    });
  });
});

// =====================
// LOGIN API
// =====================
router.post("/login", (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const password = req.body.password || "";

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const adminSql = "SELECT * FROM admin WHERE LOWER(TRIM(email)) = ?";

  db.query(adminSql, [email], (err, adminResult) => {
    if (err) {
      console.error("Login admin query error:", err.message);
      return res.status(500).json({ message: "Database error. Please try again." });
    }

    if (adminResult.length > 0) {
      const admin = adminResult[0];

      bcrypt.compare(password, admin.password, (err, isMatch) => {
        if (err) return res.status(500).send(err);

        if (!isMatch) {
          return res.json({ message: "Wrong password" });
        }

        const token = jwt.sign(
          { id: admin.admin_id, role: "admin" },
          process.env.JWT_SECRET,
          { expiresIn: "7d" }
        );

        return res.json({
          message: "Login successful",
          token,
          user: {
            id: admin.admin_id,
            name: admin.name || admin.full_name,
            email: admin.email,
            role: "admin",
          },
        });
      });
    } else {
      const userSql = "SELECT * FROM users WHERE LOWER(TRIM(email)) = ?";

      db.query(userSql, [email], (err, result) => {
        if (err) {
          console.error("Login user query error:", err.message);
          return res.status(500).json({ message: "Database error. Please try again." });
        }

        if (result.length === 0) {
          return res.json({ message: "User not found" });
        }

        const user = result[0];

        // is_verified check
        if (!user.is_verified) {
          return res.status(403).json({
            message: "Please verify your email first.",
          });
        }

        if (user.role === "student") {
          if (user.approval_status === "pending") {
            return res.status(403).json({
              message: "Your registration is pending admin approval. Please wait until you are approved.",
            });
          }
          if (user.approval_status === "rejected") {
            return res.status(403).json({
              message: "Your registration was rejected by admin. Please contact the hostel office.",
            });
          }
        }

        bcrypt.compare(password, user.password, (err, isMatch) => {
          if (err) return res.status(500).send(err);

          if (!isMatch) {
            return res.json({ message: "Wrong password" });
          }

          const token = jwt.sign(
            { id: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
          );

          res.json({
            message: "Login successful",
            token,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
              student_email: user.student_email,
              must_change_password: user.must_change_password === 1,
            },
          });
        });
      });
    }
  });
});

// =====================
// PROTECTED DASHBOARD ROUTE
// =====================
router.get("/dashboard", (req, res) => {
  const token = req.headers.authorization;

  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({ message: "Invalid token" });
    }

    res.json({
      message: "Welcome to Dashboard",
      user: decoded,
    });
  });
});

// =====================
// CHANGE PASSWORD (first login for admin-added students)
// =====================
router.post("/change-password", verifyToken, (req, res) => {
  const oldPassword = req.body.oldPassword || "";
  const newPassword = req.body.newPassword || "";
  const userId = req.user.id;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ message: "Old and new password are required" });
  }

  if (newPassword.length < 4) {
    return res.status(400).json({ message: "New password must be at least 4 characters" });
  }

  if (oldPassword === newPassword) {
    return res.status(400).json({ message: "New password must be different from old password" });
  }

  db.query("SELECT * FROM users WHERE id = ?", [userId], (err, rows) => {
    if (err) return res.status(500).send(err);

    if (rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = rows[0];

    bcrypt.compare(oldPassword, user.password, (err, isMatch) => {
      if (err) return res.status(500).send(err);

      if (!isMatch) {
        return res.status(400).json({ message: "Current password is wrong" });
      }

      bcrypt.hash(newPassword, 10, (err, hash) => {
        if (err) return res.status(500).send(err);

        const sql =
          "UPDATE users SET password = ?, must_change_password = 0 WHERE id = ?";

        db.query(sql, [hash, userId], (err) => {
          if (err) return res.status(500).send(err);

          res.json({ message: "Password changed successfully" });
        });
      });
    });
  });
});

// =====================
// ✅ FIX 2: GET STUDENT BY EMAIL ROUTE
// =====================
router.get("/get-student", (req, res) => {
  const { email } = req.query;

  if (!email) {
    return res.status(400).json({ message: "Email required" });
  }

  const sql = `
    SELECT s.id,
           s.name,
           s.email,
           s.roll_no,
           s.phone,
           (
             SELECT r.room_no
             FROM room_allocations ra
             JOIN rooms r ON r.id = ra.room_id
             WHERE ra.student_id = s.id
             ORDER BY ra.allocated_at DESC
             LIMIT 1
           ) AS room_no
    FROM students s
    WHERE LOWER(TRIM(s.email)) = LOWER(TRIM(?))
    LIMIT 1
  `;

  db.query(sql, [email], (err, result) => {
    if (err) return res.status(500).send(err);

    if (result.length === 0) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.json({ student: result[0] });
  });
});

module.exports = router;