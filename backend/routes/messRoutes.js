const express = require("express");
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

const router = express.Router();

const DEFAULT_WEEKLY_MENU = [
  { day: "Monday", breakfast: "Halwa Puri", lunch: "Chicken Karahi", dinner: "Maash Daal" },
  { day: "Tuesday", breakfast: "Omelette Toast", lunch: "Mutton Karahi", dinner: "Chana Chawal" },
  { day: "Wednesday", breakfast: "Pakoray", lunch: "Behari Kabab", dinner: "Aloo Gobi" },
  { day: "Thursday", breakfast: "Anday Halwa", lunch: "Chicken Pulao", dinner: "Palak Paneer" },
  { day: "Friday", breakfast: "Nihari", lunch: "Chicken Pulao", dinner: "Zarda Kabab" },
  { day: "Saturday", breakfast: "Chai Biscuits", lunch: "Qorma", dinner: "Moong Daal" },
  { day: "Sunday", breakfast: "Haleem", lunch: "Bhindi Gosht", dinner: "Paratha, Salad" }
];

const DEFAULT_TIMINGS = [
  { meal: "Breakfast", time: "7:30 AM - 9:00 AM" },
  { meal: "Lunch", time: "1:00 PM - 2:30 PM" },
  { meal: "Dinner", time: "8:00 PM - 9:30 PM" }
];

const DEFAULT_RULES = [
  "⏰ Be on time for meals",
  "🚫 No food waste allowed",
  "🧼 Keep dining area clean",
  "✋ Wash hands before eating"
];

const ensureTable = (callback) => {
  const createTableSql = `
    CREATE TABLE IF NOT EXISTS mess_menu (
      id INT AUTO_INCREMENT PRIMARY KEY,
      weekly_menu JSON NOT NULL,
      timings JSON NOT NULL,
      rules JSON NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `;

  db.query(createTableSql, callback);
};

const getOrCreateMenuRow = (callback) => {
  const selectSql = "SELECT * FROM mess_menu WHERE id = 1 LIMIT 1";

  db.query(selectSql, (err, rows) => {
    if (err) return callback(err);

    if (rows.length > 0) {
      return callback(null, rows);
    }

    const insertSql = "INSERT INTO mess_menu (id, weekly_menu, timings, rules) VALUES (1, ?, ?, ?)";
    db.query(
      insertSql,
      [JSON.stringify(DEFAULT_WEEKLY_MENU), JSON.stringify(DEFAULT_TIMINGS), JSON.stringify(DEFAULT_RULES)],
      (err) => {
        if (err) return callback(err);
        db.query(selectSql, callback);
      }
    );
  });
};

router.get("/", verifyToken, (req, res) => {
  ensureTable((err) => {
    if (err) return res.status(500).json({ message: "Could not initialize mess menu table." });

    getOrCreateMenuRow((err, rows) => {
      if (err) return res.status(500).json({ message: "Could not fetch mess menu." });
      const row = rows[0];
      res.json({
        weeklyMenu: JSON.parse(row.weekly_menu),
        timings: JSON.parse(row.timings),
        rules: JSON.parse(row.rules),
      });
    });
  });
});

router.put("/", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Only admin can update mess menu." });
  }

  const { weeklyMenu, timings, rules } = req.body;

  if (!Array.isArray(weeklyMenu) || !Array.isArray(timings) || !Array.isArray(rules)) {
    return res.status(400).json({ message: "weeklyMenu, timings and rules must be arrays." });
  }

  ensureTable((err) => {
    if (err) return res.status(500).json({ message: "Could not initialize mess menu table." });

    const upsertSql = `INSERT INTO mess_menu (id, weekly_menu, timings, rules)
      VALUES (1, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        weekly_menu = VALUES(weekly_menu),
        timings = VALUES(timings),
        rules = VALUES(rules)`;

    db.query(
      upsertSql,
      [JSON.stringify(weeklyMenu), JSON.stringify(timings), JSON.stringify(rules)],
      (err) => {
        if (err) return res.status(500).json({ message: "Could not update mess menu." });

        const title = "Mess Menu Updated";
        const message = "The hostel mess menu has been updated. Please check Mess Info for details.";

        // Store a notification for every student user
        const notifySql = `
          INSERT INTO notifications (user_id, role, title, message, type, status, created_at)
          SELECT id, 'student', ?, ?, 'mess', 'Sent', NOW()
          FROM users
          WHERE role = 'student'
        `;

        db.query(notifySql, [title, message], (notifyErr) => {
          if (notifyErr) console.error("Could not create student mess notifications:", notifyErr);

          const io = req.app.get("io");
          if (io) {
            io.emit("notification", { message, title });
          }

          res.json({ message: "Mess menu updated successfully." });
        });
      }
    );
  });
});

module.exports = router;
