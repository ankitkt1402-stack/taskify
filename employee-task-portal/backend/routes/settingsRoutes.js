const express = require("express");
const {
  getPreviousTaskEditingSetting,
  updatePreviousTaskEditingSetting,
} = require("../controllers/settingsController");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.get(
  "/previous-task-edits",
  authenticateToken,
  authorizeRoles("admin"),
  getPreviousTaskEditingSetting
);

router.put(
  "/previous-task-edits",
  authenticateToken,
  authorizeRoles("admin"),
  updatePreviousTaskEditingSetting
);

module.exports = router;
