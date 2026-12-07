
const express = require("express");
const router = express.Router();

const {
  getMonthlyReport,
  saveMonthlyEntry,
} = require("../controllers/monthlyReportController");

const { authenticateToken } = require("../middleware/authMiddleware");

router.get("/", authenticateToken, getMonthlyReport);
router.post("/", authenticateToken, saveMonthlyEntry);

module.exports = router;