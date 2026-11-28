const express = require("express");
const router = express.Router();

const {
  getFees,
  getFeesByStudent,
  getChildFeesForParent,
  getMyFees,
  generateFees,
  updateFeeStatus,
  deleteFee,
  cleanupCorruptedFees,
} = require("../controllers/feeController");

const verifyToken = require("../middleware/auth");

// GET ALL FEES (Admin)
router.get("/", verifyToken, getFees);

// GET MY FEES (Student - logged in user)
router.get("/my/fees", verifyToken, getMyFees);

// GET FEES BY STUDENT (Student portal)
router.get("/student/:studentId", verifyToken, getFeesByStudent);

// GET FEES FOR PARENT'S LINKED CHILD
router.get("/parent/child", verifyToken, getChildFeesForParent);

// GENERATE MONTHLY FEES (Admin)
router.post("/generate", verifyToken, generateFees);

// UPDATE FEE STATUS (Admin)
router.put("/:id", verifyToken, updateFeeStatus);

// DELETE FEE (Admin)
router.delete("/:id", verifyToken, deleteFee);

// CLEANUP CORRUPTED MAY 31 FEES (Admin)
router.post("/cleanup/corrupted", verifyToken, cleanupCorruptedFees);

module.exports = router;
