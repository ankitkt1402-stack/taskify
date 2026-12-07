const express = require("express");
const router = express.Router();

const { register, login } = require("../controllers/authController");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Only logged-in Admin can create accounts
router.post(
  "/register",
  authenticateToken,
  authorizeRoles("admin"),
  register
);

// Login remains public
router.post("/login", login);

module.exports = router;