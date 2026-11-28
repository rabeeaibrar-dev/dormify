const db = require("../config/db");

// Get all rooms
const getAllRooms = (callback) => {
  db.query("SELECT * FROM rooms ORDER BY created_at DESC", callback);
};

// Add room
const addRoom = (data, callback) => {
  const { room_no, type, capacity, floor } = data;
  db.query(
    "INSERT INTO rooms (room_no, type, capacity, floor, occupied) VALUES (?, ?, ?, ?, 0)",
    [room_no, type, capacity, floor],
    callback
  );
};

// Update room
const updateRoom = (id, data, callback) => {
  const { room_no, type, capacity, floor } = data;
  db.query(
    "UPDATE rooms SET room_no = ?, type = ?, capacity = ?, floor = ? WHERE id = ?",
    [room_no, type, capacity, floor, id],
    callback
  );
};

// Delete room
const deleteRoom = (id, callback) => {
  db.query("DELETE FROM rooms WHERE id = ?", [id], callback);
};

module.exports = { getAllRooms, addRoom, updateRoom, deleteRoom };