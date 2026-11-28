const db = require("../config/db");

exports.sendNotification = (user_id, role, title, message, type = "system") => {
  const sql = `INSERT INTO notifications (user_id, role, title, message, type, status, created_at) 
               VALUES (?, ?, ?, ?, ?, 'Sent', NOW())`;
  db.query(sql, [user_id, role, title, message, type], (err) => {
    if (err) console.error("Notification insert error:", err);
  });
};

exports.getStudentNotifications = (req, res) => {
  const user_id = req.user.id;
  db.query(
    `SELECT * FROM notifications WHERE user_id = ? AND role = 'student' ORDER BY created_at DESC`,
    [user_id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
};

exports.getAdminNotifications = (req, res) => {
  db.query(
    `SELECT * FROM notifications WHERE role = 'admin' ORDER BY created_at DESC`,
    [],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
};

exports.getParentNotifications = (req, res) => {
  const user_id = req.user.id;
  db.query(
    `SELECT * FROM notifications WHERE user_id = ? AND role = 'parent' ORDER BY created_at DESC`,
    [user_id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
};

exports.markAllRead = (req, res) => {
  const user_id = req.user.id;
  const role = req.user.role;

  let sql, params;

  if (role === "admin") {
    sql = `UPDATE notifications SET status = 'Read', is_read = 1 WHERE role = 'admin'`;
    params = [];
  } else if (role === "parent") {
    sql = `UPDATE notifications SET status = 'Read', is_read = 1 WHERE user_id = ? AND role = 'parent'`;
    params = [user_id];
  } else {
    sql = `UPDATE notifications SET status = 'Read', is_read = 1 WHERE user_id = ? AND role = 'student'`;
    params = [user_id];
  }

  db.query(sql, params, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "All notifications marked as read" });
  });
};

exports.deleteNotification = (req, res) => {
  const { id } = req.params;
  db.query(`DELETE FROM notifications WHERE id = ?`, [id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Notification deleted" });
  });
};

exports.getUnreadCount = (req, res) => {
  const role = req.user.role;

  let sql, params;

  if (role === "admin") {
    sql = `SELECT COUNT(*) as count FROM notifications WHERE role = 'admin' AND is_read = 0`;
    params = [];
  } else if (role === "parent") {
    sql = `SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND role = 'parent' AND is_read = 0`;
    params = [req.user.id];
  } else {
    sql = `SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND role = 'student' AND is_read = 0`;
    params = [req.user.id];
  }

  db.query(sql, params, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json({ count: result[0].count });
  });
};