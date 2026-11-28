const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/auth");
const uploadProfile = require("../middleware/profileMulter");
const {
  getMyProfile,
  updateMyProfile,
  uploadProfilePicture,
  getMyProfilePicture,
} = require("../controllers/profileController");

router.get("/me", verifyToken, getMyProfile);
router.put("/me", verifyToken, updateMyProfile);
router.get("/picture", verifyToken, getMyProfilePicture);
router.post("/upload-picture", verifyToken, (req, res) => {
  uploadProfile.single("profile_picture")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || "Upload failed" });
    }
    uploadProfilePicture(req, res);
  });
});

module.exports = router;
