const express = require("express");
const router = express.Router();
const { getRooms, addRoom, updateRoom, deleteRoom, getMyRoom, assignRoom } = require("../controllers/roomController");
const verifyToken = require("../middleware/auth");

// GET all rooms
router.get("/", verifyToken, getRooms);

// GET room info for logged in student
router.get("/my-room", verifyToken, getMyRoom);

// POST add room
router.post("/", verifyToken, addRoom);

// POST assign room to student
router.post("/assign", verifyToken, assignRoom);

// PUT update room
router.put("/:id", verifyToken, updateRoom);

// DELETE room
router.delete("/:id", verifyToken, deleteRoom);

module.exports = router;