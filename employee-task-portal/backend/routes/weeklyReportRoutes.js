const express = require("express");

const router = express.Router();

const {
  getWeeklyReport,
} = require("../controllers/weeklyReportController");

const {
  authenticateToken,
} = require("../middleware/authMiddleware");

router.get(
  "/",
  authenticateToken,
  getWeeklyReport
);

module.exports = router;