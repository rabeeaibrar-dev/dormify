const express = require("express");
const router = express.Router();
const {
  getFeeSummary,
  getRoomOccupancy,
  getComplaintsReport,
  getReportStats,
} = require("../controllers/reportsController");

// Reports Routes
router.get("/stats", getReportStats);           // Overall summary cards
router.get("/fee-summary", getFeeSummary);       // Fee pie chart + table
router.get("/room-occupancy", getRoomOccupancy); // Room bar chart + table
router.get("/complaints", getComplaintsReport);  // Complaints chart + table

module.exports = router;