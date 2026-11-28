const db = require("../config/db");

// Get all students
const getAllStudents = (callback) => {
  db.query("SELECT * FROM students", callback);
};

// Add student
const addStudent = (data, callback) => {
  const { name, roll_no, phone, email, user_id } = data;
  db.query(
    "INSERT INTO students (name, roll_no, phone, email, user_id) VALUES (?, ?, ?, ?, ?)",
    [name, roll_no, phone, email, user_id],
    callback
  );
};

// Update student
const updateStudent = (id, data, callback) => {
  const { name, roll_no, phone, email } = data;
  db.query(
    "UPDATE students SET name = ?, roll_no = ?, phone = ?, email = ? WHERE id = ?",
    [name, roll_no, phone, email, id],
    callback
  );
};

// Delete student
const deleteStudent = (id, callback) => {
  db.query("DELETE FROM students WHERE id = ?", [id], callback);
};

module.exports = { getAllStudents, addStudent, updateStudent, deleteStudent };