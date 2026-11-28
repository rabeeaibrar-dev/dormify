/**
 * Create or reset an admin account (stores bcrypt hash — required for login).
 * Usage: node scripts/reset-admin-password.js <email> <password> [name]
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");

const email = process.argv[2]?.trim();
const password = process.argv[3];
const name = process.argv[4]?.trim() || "Hostel Admin";

if (!email || !password) {
  console.log("Usage: node scripts/reset-admin-password.js <email> <password> [name]");
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 10);

const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "dormify",
});

db.query("SELECT admin_id FROM admin WHERE email = ?", [email], (err, rows) => {
  if (err) {
    console.error("Error:", err.message);
    process.exit(1);
  }

  if (rows.length === 0) {
    db.query(
      "INSERT INTO admin (name, full_name, email, password) VALUES (?, ?, ?, ?)",
      [name, name, email, hash],
      (insertErr) => {
        if (insertErr) {
          console.error("Error:", insertErr.message);
          process.exit(1);
        }
        console.log(`Admin account created for ${email}`);
        console.log("Log in on the website with role: Admin.");
        db.end();
      }
    );
    return;
  }

  db.query(
    "UPDATE admin SET password = ?, name = ?, full_name = ? WHERE email = ?",
    [hash, name, name, email],
    (updateErr, result) => {
      if (updateErr) {
        console.error("Error:", updateErr.message);
        process.exit(1);
      }
      if (result.affectedRows === 0) {
        console.error(`No admin found with email: ${email}`);
        process.exit(1);
      }
      console.log(`Password updated for ${email}`);
      console.log("You can now log in with that email and the new password (role: Admin).");
      db.end();
    }
  );
});
