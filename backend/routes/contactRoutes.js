const express = require("express");
const router = express.Router();
const db = require("../config/db");

// CONTACT US - SEND MESSAGE
router.post("/contact", (req, res) => {
  const { name, email, message } = req.body;

  // required fields check
  if (!name || !email || !message) {
    return res.status(400).json({ msg: "All fields required" });
  }

  // email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ msg: "Invalid email format" });
  }

  const sql = `
    INSERT INTO contact_messages (name, email, message)
    VALUES (?, ?, ?)
  `;

  db.query(sql, [name, email, message], (err, result) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ msg: "Database error" });
    }

    res.json({ msg: "Message sent successfully" });
  });
});

module.exports = router;