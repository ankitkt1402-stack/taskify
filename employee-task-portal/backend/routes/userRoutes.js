const express = require("express");

const router = express.Router();

const {
  authenticateToken,
  authorizeRoles,

} = require("../middleware/authMiddleware");

const { deleteUser } = require("../controllers/userController");

const {
  getUsers,
  getUserById,
} = require("../controllers/userController");


// Get all users
router.get(
  "/",
  authenticateToken,
  getUsers
);

// Get single user
router.get(
  "/:id",
  authenticateToken,
  getUserById
);



// Only Admin can delete an account
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("admin"),
  deleteUser
);

module.exports = router;