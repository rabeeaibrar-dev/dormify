const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/auth");
const { addComplaint, getComplaints, updateComplaint } = require("../controllers/complaintController");

router.post("/add", verifyToken, addComplaint);
router.get("/all", verifyToken, getComplaints);
router.put("/update/:id", verifyToken, updateComplaint);

module.exports = router;