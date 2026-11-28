const db = require("../config/db");

// ─── 1. Fee Summary ───────────────────────────────────────────────────────────
const getFeeSummary = (req, res) => {
  const { month, year } = req.query;

  let whereClause = "";
  const params = [];

  if (month && year) {
    whereClause = "WHERE MONTH(f.due_date) = ? AND YEAR(f.due_date) = ?";
    params.push(month, year);
  } else if (year) {
    whereClause = "WHERE YEAR(f.due_date) = ?";
    params.push(year);
  }

  const summaryQuery = `
    SELECT 
      SUM(CASE WHEN f.status = 'Paid' THEN 1 ELSE 0 END) AS paid,
      SUM(CASE WHEN f.status = 'Unpaid' THEN 1 ELSE 0 END) AS unpaid,
      COUNT(*) AS total
    FROM fees f
    ${whereClause}`;

  db.query(summaryQuery, params, (err, summaryResult) => {
    if (err) {
      console.error("Fee Summary Error:", err);
      return res.status(500).json({ error: "Server error" });
    }

    const detailsQuery = `
      SELECT 
        s.name AS student_name,
        s.roll_no,
        r.room_no,
        f.amount,
        f.status,
        f.due_date,
        fc.challan_url
      FROM fees f
      JOIN students s ON f.student_id = s.id
      LEFT JOIN room_allocations ra ON ra.student_id = s.id
      LEFT JOIN rooms r ON ra.room_id = r.id
      LEFT JOIN fee_challans fc ON fc.fee_id = f.id
      ${whereClause}
      ORDER BY f.due_date DESC`;

    db.query(detailsQuery, params, (err2, detailsResult) => {
      if (err2) {
        console.error("Fee Details Error:", err2);
        return res.status(500).json({ error: "Server error" });
      }

      res.json({
        summary: {
          paid: summaryResult[0].paid || 0,
          unpaid: summaryResult[0].unpaid || 0,
          total: summaryResult[0].total || 0,
        },
        details: detailsResult,
      });
    });
  });
};

// ─── 2. Room Occupancy ────────────────────────────────────────────────────────
const getRoomOccupancy = (req, res) => {
  const { floor, type } = req.query;

  let whereClause = "WHERE 1=1";
  const params = [];

  if (floor) { whereClause += " AND r.floor = ?"; params.push(floor); }
  if (type)  { whereClause += " AND r.type = ?";  params.push(type);  }

  const roomsQuery = `
    SELECT 
      r.room_no,
      r.type,
      r.floor,
      r.capacity,
      r.occupied,
      (r.capacity - r.occupied) AS vacant
    FROM rooms r
    ${whereClause}
    ORDER BY r.room_no`;

  db.query(roomsQuery, params, (err, roomsResult) => {
    if (err) {
      console.error("Room Occupancy Error:", err);
      return res.status(500).json({ error: "Server error" });
    }

    const statsQuery = `
      SELECT 
        COUNT(*) AS total_rooms,
        SUM(capacity) AS total_capacity,
        SUM(occupied) AS total_occupied,
        SUM(capacity - occupied) AS total_vacant
      FROM rooms r
      ${whereClause}`;

    db.query(statsQuery, params, (err2, statsResult) => {
      if (err2) {
        console.error("Room Stats Error:", err2);
        return res.status(500).json({ error: "Server error" });
      }

      res.json({
        stats: statsResult[0],
        rooms: roomsResult,
      });
    });
  });
};

// ─── 3. Complaints Report ─────────────────────────────────────────────────────
const getComplaintsReport = (req, res) => {
  const { status, type } = req.query;

  let whereClause = "WHERE 1=1";
  const params = [];

  if (status) { whereClause += " AND c.status = ?"; params.push(status); }
  if (type)   { whereClause += " AND c.type = ?";   params.push(type);   }

  const summaryQuery = `
    SELECT 
      SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
      SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
      COUNT(*) AS total
    FROM complaints`;

  db.query(summaryQuery, [], (err, summaryResult) => {
    if (err) {
      console.error("Complaints Summary Error:", err);
      return res.status(500).json({ error: "Server error" });
    }

    const byTypeQuery = `
      SELECT type, COUNT(*) AS count 
      FROM complaints 
      GROUP BY type 
      ORDER BY count DESC`;

    db.query(byTypeQuery, [], (err2, byTypeResult) => {
      if (err2) {
        console.error("Complaints ByType Error:", err2);
        return res.status(500).json({ error: "Server error" });
      }

      const detailsQuery = `
        SELECT 
          c.id,
          s.name AS student_name,
          s.roll_no,
          c.room_no,
          c.title,
          c.type,
          c.status,
          c.assigned_to,
          c.created_at
        FROM complaints c
        LEFT JOIN students s ON c.student_id = s.id
        ${whereClause}
        ORDER BY c.created_at DESC`;

      db.query(detailsQuery, params, (err3, detailsResult) => {
        if (err3) {
          console.error("Complaints Details Error:", err3);
          return res.status(500).json({ error: "Server error" });
        }

        res.json({
          summary: summaryResult[0],
          byType: byTypeResult,
          details: detailsResult,
        });
      });
    });
  });
};

// ─── 4. Overall Stats ─────────────────────────────────────────────────────────
const getReportStats = (req, res) => {
  db.query(
    `SELECT COUNT(*) AS total,
      SUM(CASE WHEN status='Paid' THEN 1 ELSE 0 END) AS paid,
      SUM(CASE WHEN status='Unpaid' THEN 1 ELSE 0 END) AS unpaid
     FROM fees`,
    [],
    (err, feeResult) => {
      if (err) {
        console.error("Stats Error:", err);
        return res.status(500).json({ error: "Server error" });
      }

      db.query(
        `SELECT COUNT(*) AS total_rooms,
          SUM(occupied) AS occupied,
          SUM(capacity - occupied) AS vacant
         FROM rooms`,
        [],
        (err2, roomResult) => {
          if (err2) {
            console.error("Stats Error:", err2);
            return res.status(500).json({ error: "Server error" });
          }

          db.query(
            `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status='Pending' THEN 1 ELSE 0 END) AS pending,
              SUM(CASE WHEN status='Resolved' THEN 1 ELSE 0 END) AS resolved
             FROM complaints`,
            [],
            (err3, complaintResult) => {
              if (err3) {
                console.error("Stats Error:", err3);
                return res.status(500).json({ error: "Server error" });
              }

              db.query(
                `SELECT COUNT(*) AS total FROM students`,
                [],
                (err4, studentResult) => {
                  if (err4) {
                    console.error("Stats Error:", err4);
                    return res.status(500).json({ error: "Server error" });
                  }

                  res.json({
                    fees: feeResult[0],
                    rooms: roomResult[0],
                    complaints: complaintResult[0],
                    students: studentResult[0],
                  });
                }
              );
            }
          );
        }
      );
    }
  );
};

module.exports = {
  getFeeSummary,
  getRoomOccupancy,
  getComplaintsReport,
  getReportStats,
};