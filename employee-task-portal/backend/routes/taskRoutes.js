const express = require("express");

const router = express.Router();

const {
  createTask,
  createTasksBulk,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  getTasksByEmployee,
} = require("../controllers/taskController");

const {
  authenticateToken,
} = require("../middleware/authMiddleware");


// Create Task
router.post(
  "/",
  authenticateToken,
  createTask
);

router.post(
  "/bulk",
  authenticateToken,
  createTasksBulk
);


// Get All / My Tasks
router.get(
  "/",
  authenticateToken,
  getTasks
);


// Get Single Task
router.get(
  "/:id",
  authenticateToken,
  getTaskById
);

// Update Task
router.put(
  "/:id",
  authenticateToken,
  updateTask
);

// Delete
router.delete(
  "/:id",
  authenticateToken,
  deleteTask
);

router.get(
  "/employee/:id",
  authenticateToken,
  getTasksByEmployee
);

module.exports = router;