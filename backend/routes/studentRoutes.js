const express = require("express");
const router = express.Router();
const {
  getStudents,
  getStudentRegistrations,
  updateRegistrationStatus,
  addStudent,
  updateStudent,
  deleteStudent,
} = require("../controllers/studentController");
const verifyToken = require("../middleware/auth");

// GET student registrations (admin)
router.get("/registrations", verifyToken, getStudentRegistrations);

// PUT approve/reject registration (admin)
router.put("/registrations/:userId/status", verifyToken, updateRegistrationStatus);

// GET approved students
router.get("/", verifyToken, getStudents);

// POST add student
router.post("/", verifyToken, addStudent);

// PUT update student
router.put("/:id", verifyToken, updateStudent);

// DELETE student
router.delete("/:id", verifyToken, deleteStudent);

module.exports = router;