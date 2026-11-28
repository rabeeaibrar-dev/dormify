const db = require("../config/db");
const Room = require("../models/Room");
const { sendNotification } = require("./notificationController");

// GET all rooms
const getRooms = (req, res) => {
  const sql = `
    SELECT r.id AS room_id, r.room_no, r.type, r.capacity, r.floor, r.occupied,
           s.id AS student_id, s.name AS student_name, s.roll_no AS student_roll_no
    FROM rooms r
    LEFT JOIN room_allocations ra ON ra.room_id = r.id
    LEFT JOIN students s ON s.id = ra.student_id
    ORDER BY r.created_at DESC
  `;

  db.query(sql, (err, rows) => {
    if (err) return res.status(500).json({ message: "Database error", err });

    const roomsMap = {};
    rows.forEach((row) => {
      if (!roomsMap[row.room_id]) {
        roomsMap[row.room_id] = {
          id: row.room_id,
          room_no: row.room_no,
          type: row.type,
          capacity: row.capacity,
          floor: row.floor,
          occupied: 0,
          assigned_students: [],
        };
      }
      if (row.student_id) {
        roomsMap[row.room_id].assigned_students.push({
          id: row.student_id,
          name: row.student_name,
          roll_no: row.student_roll_no,
        });
      }
    });

    Object.values(roomsMap).forEach((room) => {
      room.occupied = room.assigned_students.length;
    });

    res.status(200).json(Object.values(roomsMap));
  });
};

// POST add room
const addRoom = (req, res) => {
  const { room_no, type, capacity, floor } = req.body;

  if (!room_no || !capacity || !floor) {
    return res.status(400).json({ message: "Room No, Capacity and Floor are required" });
  }

  Room.addRoom({ room_no, type, capacity, floor }, (err, result) => {
    if (err) return res.status(500).json({ message: "Database error", err });
    res.status(201).json({ message: "Room added successfully", id: result.insertId });
  });
};

// PUT update room
const updateRoom = (req, res) => {
  const { id } = req.params;
  const { room_no, type, capacity, floor } = req.body;

  if (!room_no || !capacity || !floor) {
    return res.status(400).json({ message: "Room No, Capacity and Floor are required" });
  }

  Room.updateRoom(id, { room_no, type, capacity, floor }, (err, result) => {
    if (err) return res.status(500).json({ message: "Database error", err });
    res.status(200).json({ message: "Room updated successfully" });
  });
};

// DELETE room
const deleteRoom = (req, res) => {
  const { id } = req.params;

  Room.deleteRoom(id, (err, result) => {
    if (err) return res.status(500).json({ message: "Database error", err });
    res.status(200).json({ message: "Room deleted successfully" });
  });
};

// GET room info for logged in student
const getMyRoom = (req, res) => {
  const user_id = req.user.id;

  db.query(
    "SELECT id, name FROM students WHERE user_id = ?",
    [user_id],
    (err, studentRows) => {
      if (err) return res.status(500).json({ message: "Database error", err });
      if (studentRows.length === 0)
        return res.status(404).json({ message: "Student not found" });

      const student_id = studentRows[0].id;
      const student_name = studentRows[0].name;

      const sql = `
        SELECT r.room_no, r.type, r.capacity, r.floor, ra.allocated_at
        FROM room_allocations ra
        JOIN rooms r ON ra.room_id = r.id
        WHERE ra.student_id = ?
      `;

      db.query(sql, [student_id], (err, roomRows) => {
        if (err) return res.status(500).json({ message: "Database error", err });
        if (roomRows.length === 0)
          return res.status(404).json({ message: "No room allocated" });

        const room = roomRows[0];
        res.json({
          studentName: student_name,
          roomNo: room.room_no,
          type: room.type,
          capacity: room.capacity,
          floor: room.floor,
          allocatedAt: room.allocated_at,
        });
      });
    }
  );
};

const recalcRoomOccupied = (roomId, callback) => {
  db.query(
    "SELECT COUNT(*) AS occupied FROM room_allocations WHERE room_id = ?",
    [roomId],
    (err, rows) => {
      if (err) return callback(err);
      const occupied = rows[0]?.occupied || 0;
      db.query(
        "UPDATE rooms SET occupied = ? WHERE id = ?",
        [occupied, roomId],
        callback
      );
    }
  );
};

// POST assign room to student
const assignRoom = (req, res) => {
  const { room_id, student_id } = req.body;

  if (!room_id || !student_id) {
    return res.status(400).json({ message: "Room and Student are required" });
  }

  // Check if student already has a room
  db.query(
    "SELECT id, room_id FROM room_allocations WHERE student_id = ?",
    [student_id],
    (err, existingRows) => {
      if (err) return res.status(500).json({ message: "Database error", err });

      const existingAllocation = existingRows[0] || null;

      db.query(
        `SELECT r.id, r.capacity, COUNT(ra.student_id) AS current_occupied
         FROM rooms r
         LEFT JOIN room_allocations ra ON ra.room_id = r.id
         WHERE r.id = ?
         GROUP BY r.id`,
        [room_id],
        (err, roomRows) => {
          if (err) return res.status(500).json({ message: "Database error", err });
          if (roomRows.length === 0) return res.status(404).json({ message: "Room not found" });

          const room = roomRows[0];
          const isSameRoom = existingAllocation && existingAllocation.room_id === room_id;
          const roomIsFull = room.current_occupied >= room.capacity;

          if (!isSameRoom && roomIsFull) {
            return res.status(400).json({ message: "Room is full" });
          }

          const finalizeAssignment = (callback) => {
            db.query(
              `SELECT user_id FROM students WHERE id = ?`,
              [student_id],
              (err, rows) => {
                if (err) return callback(err);

                if (rows.length > 0) {
                  const user_id = rows[0].user_id;

                  db.query(
                    `SELECT room_no FROM rooms WHERE id = ?`,
                    [room_id],
                    (err, roomRows) => {
                      if (err) return callback(err);

                      const room_no = roomRows[0]?.room_no || "";
                      sendNotification(
                        user_id,
                        "student",
                        "Room Assigned",
                        `You have been assigned Room ${room_no}`,
                        "system"
                      );

                      const io = req.app.get("io");
                      if (io) {
                        io.emit("notification", {
                          user_id,
                          message: `You have been assigned Room ${room_no}`,
                        });
                      }

                      callback(null);
                    }
                  );
                } else {
                  callback(null);
                }
              }
            );
          };

          const recalcAffectedRooms = (callback) => {
            const roomIds = [room_id];
            if (existingAllocation && existingAllocation.room_id !== room_id) {
              roomIds.push(existingAllocation.room_id);
            }

            const runNext = (index) => {
              if (index >= roomIds.length) return callback(null);
              recalcRoomOccupied(roomIds[index], (err) => {
                if (err) return callback(err);
                runNext(index + 1);
              });
            };

            runNext(0);
          };

          const saveAllocation = () => {
            if (existingAllocation) {
              if (isSameRoom) {
                return res.json({ message: "Student already assigned to this room" });
              }

              db.query(
                "UPDATE room_allocations SET room_id = ? WHERE student_id = ?",
                [room_id, student_id],
                (err) => {
                  if (err) return res.status(500).json({ message: "Allocation error", err });

                  recalcAffectedRooms((err) => {
                    if (err) return res.status(500).json({ message: "Update error", err });
                    finalizeAssignment((err) => {
                      if (err) return res.status(500).json({ message: "Notification error", err });
                      res.json({ message: "Room reassigned successfully" });
                    });
                  });
                }
              );
            } else {
              db.query(
                "INSERT INTO room_allocations (student_id, room_id) VALUES (?, ?)",
                [student_id, room_id],
                (err) => {
                  if (err) return res.status(500).json({ message: "Allocation error", err });

                  recalcAffectedRooms((err) => {
                    if (err) return res.status(500).json({ message: "Update error", err });
                    finalizeAssignment((err) => {
                      if (err) return res.status(500).json({ message: "Notification error", err });
                      res.json({ message: "Room assigned successfully" });
                    });
                  });
                }
              );
            }
          };

          saveAllocation();
        }
      );
    }
  );
};

module.exports = { getRooms, addRoom, updateRoom, deleteRoom, getMyRoom, assignRoom };