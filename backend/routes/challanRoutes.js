const express = require("express");
const router = express.Router();

const {
  uploadChallan,
  getAllChallans,
  getMyChallan,
  updateChallanStatus,
} = require("../controllers/challanController");

const verifyToken = require("../middleware/auth");
const upload = require("../middleware/multer"); // ← ye zaroori hai!

// ADMIN — GET ALL CHALLANS
router.get("/", verifyToken, getAllChallans);

// STUDENT — GET MY CHALLANS
router.get("/my/challans", verifyToken, getMyChallan);

// STUDENT — UPLOAD SLIP
router.post(
  "/upload",
  verifyToken,
  upload.single("challan"), // ← multer yahan lagta hai
  uploadChallan
);

// ADMIN — VERIFY / REJECT
router.put("/:id", verifyToken, updateChallanStatus);

module.exports = router;