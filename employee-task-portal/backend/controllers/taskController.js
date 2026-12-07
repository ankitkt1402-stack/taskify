const pool = require("../config/db");
const {
  getPreviousTaskEditingEnabled,
} = require("../services/portalSettings");

const formatLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatUtcDate = (date) =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(
    date.getUTCDate()
  ).padStart(2, "0")}`;

const isValidDateOnly = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const getWeekRangeForDate = (dateString) => {
  const [year, month, day] = dateString.split("-").map(Number);
  const monday = new Date(Date.UTC(year, month - 1, day));
  const weekday = monday.getUTCDay();
  monday.setUTCDate(monday.getUTCDate() + (weekday === 0 ? -6 : 1 - weekday));

  const saturday = new Date(monday);
  saturday.setUTCDate(monday.getUTCDate() + 5);

  return {
    week_start: formatUtcDate(monday),
    week_end: formatUtcDate(saturday),
  };
};


// =====================================================
// CREATE TASK
// =====================================================

const createTask = async (req, res) => {
  try {
    
    const { title, description, assigned_to, department_id, project_id, priority, start_date, } = req.body;

    // Required field validation
    if (!title || !assigned_to) {
      return res.status(400).json({
        message: "Title and assigned_to are required",
      });
    }

    const taskDate = start_date || formatLocalDate(new Date());
    if (!isValidDateOnly(taskDate)) {
      return res.status(400).json({
        message: "start_date must be a valid YYYY-MM-DD date.",
      });
    }

    const { week_start, week_end } = getWeekRangeForDate(taskDate);

    // Check whether assigned employee exists
    const userResult = await pool.query(
      "SELECT id FROM users WHERE id = $1",
      [assigned_to]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        message: "Assigned employee not found",
      });
    }

    // Create task
    const result = await pool.query(
      `INSERT INTO tasks
      (
        title,
        description,
        assigned_to,
        created_by,
        department_id,
        project_id,
        priority,
        start_date,
         end_date,
        week_start,
  week_end
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING *`,
      [
        title,
        description || null,
        assigned_to,
        req.user.id,
        department_id || null,
        project_id || null,
        priority || "medium",
        taskDate,
        null,
        week_start,
        week_end,
      ]
    );

    res.status(201).json({
      message: "Task created successfully",
      task: result.rows[0],
    });

  } catch (error) {
    console.error("Create task error:", error);

    res.status(500).json({
      message: "Error creating task",
    });
  }
};

const createTasksBulk = async (req, res) => {
  const tasks = req.body?.tasks;

  if (!Array.isArray(tasks) || tasks.length === 0 || tasks.length > 100) {
    return res.status(400).json({
      message: "Provide between 1 and 100 tasks.",
    });
  }

  const allowedPriorities = ["low", "medium", "high", "urgent"];
  const rows = [];

  for (const task of tasks) {
    const title = typeof task?.title === "string" ? task.title.trim() : "";
    const startDate = task?.start_date;
    const priority = String(task?.priority || "medium").toLowerCase();

    if (!title || !isValidDateOnly(startDate)) {
      return res.status(400).json({
        message: "Each task needs a title and a valid start_date.",
      });
    }

    if (!allowedPriorities.includes(priority)) {
      return res.status(400).json({
        message: `Invalid priority for task "${title}".`,
      });
    }

    const { week_start, week_end } = getWeekRangeForDate(startDate);
    rows.push({
      title,
      description:
        typeof task.description === "string"
          ? task.description.trim() || null
          : null,
      priority,
      startDate,
      week_start,
      week_end,
    });
  }

  try {
    const userResult = await pool.query(
      "SELECT id FROM users WHERE id = $1",
      [req.user.id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        message: "Employee not found.",
      });
    }

    const values = [];
    const valueGroups = rows.map((task, index) => {
      const offset = index * 11;
      values.push(
        task.title,
        task.description,
        req.user.id,
        req.user.id,
        null,
        null,
        task.priority,
        task.startDate,
        null,
        task.week_start,
        task.week_end
      );

      return `(${Array.from(
        { length: 11 },
        (_, valueIndex) => `$${offset + valueIndex + 1}`
      ).join(", ")})`;
    });

    const result = await pool.query(
      `INSERT INTO tasks (
         title,
         description,
         assigned_to,
         created_by,
         department_id,
         project_id,
         priority,
         start_date,
         end_date,
         week_start,
         week_end
       )
       VALUES ${valueGroups.join(", ")}
       RETURNING *`,
      values
    );

    return res.status(201).json({
      message: "Tasks created successfully.",
      count: result.rows.length,
      tasks: result.rows,
    });
  } catch (error) {
    console.error("Create weekly tasks error:", error);
    return res.status(500).json({
      message: "Failed to create weekly tasks.",
    });
  }
};


// =====================================================
// GET TASKS
// =====================================================

const getTasks = async (req, res) => {
  try {
    let query;
    let values = [];

    // =================================================
    // ADMIN → ALL TASKS
    // =================================================

    if (req.user.role === "admin") {

      query = `
        SELECT
          t.*,
          COALESCE(t.start_date, t.week_start::date, t.created_at::date) < CURRENT_DATE AS is_previous_task,
          assigned_user.name AS assigned_to_name,
          creator.name AS created_by_name,
          d.name AS department_name,
          p.name AS project_name
        FROM tasks t

        LEFT JOIN users assigned_user
          ON t.assigned_to = assigned_user.id

        LEFT JOIN users creator
          ON t.created_by = creator.id

        LEFT JOIN departments d
          ON t.department_id = d.id

        LEFT JOIN projects p
          ON t.project_id = p.id

        ORDER BY t.created_at DESC
      `;
    }


    // =================================================
    // EMPLOYEE → ONLY OWN TASKS
    // =================================================

    else if (req.user.role === "employee") {

      query = `
        SELECT
          t.*,
          COALESCE(t.start_date, t.week_start::date, t.created_at::date) < CURRENT_DATE AS is_previous_task,
          assigned_user.name AS assigned_to_name,
          creator.name AS created_by_name,
          d.name AS department_name,
          p.name AS project_name
        FROM tasks t

        LEFT JOIN users assigned_user
          ON t.assigned_to = assigned_user.id

        LEFT JOIN users creator
          ON t.created_by = creator.id

        LEFT JOIN departments d
          ON t.department_id = d.id

        LEFT JOIN projects p
          ON t.project_id = p.id

        WHERE t.assigned_to = $1

        ORDER BY t.created_at DESC
      `;

      values = [req.user.id];
    }


    // =================================================
    // MANAGER → THEIR DEPARTMENT TASKS
    // =================================================

    else if (req.user.role === "manager") {

      // Get manager department
      const managerResult = await pool.query(
        "SELECT department_id FROM users WHERE id = $1",
        [req.user.id]
      );

      if (managerResult.rows.length === 0) {
        return res.status(404).json({
          message: "Manager not found",
        });
      }

      const departmentId =
        managerResult.rows[0].department_id;

      query = `
        SELECT
          t.*,
          assigned_user.name AS assigned_to_name,
          creator.name AS created_by_name,
          d.name AS department_name,
          p.name AS project_name
        FROM tasks t

        LEFT JOIN users assigned_user
          ON t.assigned_to = assigned_user.id

        LEFT JOIN users creator
          ON t.created_by = creator.id

        LEFT JOIN departments d
          ON t.department_id = d.id

        LEFT JOIN projects p
          ON t.project_id = p.id

        WHERE assigned_user.department_id = $1

        ORDER BY t.created_at DESC
      `;

      values = [departmentId];
    }


    // =================================================
    // INVALID ROLE
    // =================================================

    else {

      return res.status(403).json({
        message: "Invalid user role",
      });
    }


    // Execute query
    const result = await pool.query(query, values);
    let tasks = result.rows;
    const isEmployee = String(req.user.role || "").toLowerCase() === "employee";

    if (isEmployee && tasks.some((task) => task.is_previous_task)) {
      const previousTaskEditingEnabled =
        await getPreviousTaskEditingEnabled();

      tasks = tasks.map((task) => ({
        ...task,
        can_edit: !task.is_previous_task || previousTaskEditingEnabled,
      }));
    } else {
      tasks = tasks.map((task) => ({ ...task, can_edit: true }));
    }

    res.status(200).json({
      count: tasks.length,
      tasks,
    });

  } catch (error) {

    console.error(
      "Get tasks error:",
      error
    );

    res.status(500).json({
      message: "Error fetching tasks",
      error: error.message,
    });
  }
};


// =====================================================
// GET TASK BY ID
// =====================================================

const getTaskById = async (req, res) => {

  try {

    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT
        t.*,
        COALESCE(t.start_date, t.week_start::date, t.created_at::date) < CURRENT_DATE AS is_previous_task,
        assigned_user.name AS assigned_to_name,
        creator.name AS created_by_name,
        d.name AS department_name,
        p.name AS project_name

      FROM tasks t

      LEFT JOIN users assigned_user
        ON t.assigned_to = assigned_user.id

      LEFT JOIN users creator
        ON t.created_by = creator.id

      LEFT JOIN departments d
        ON t.department_id = d.id

      LEFT JOIN projects p
        ON t.project_id = p.id

      WHERE t.id = $1
      `,
      [id]
    );


    // Task not found
    if (result.rows.length === 0) {

      return res.status(404).json({
        message: "Task not found",
      });

    }


    const task = result.rows[0];



    const isEmployee = String(req.user.role || "").toLowerCase() === "employee";
    const ownsTask = Number(task.assigned_to) === Number(req.user.id);

    if (isEmployee && !ownsTask) {

      return res.status(403).json({
        message:
          "You do not have permission to view this task",
      });

    }

    let canEdit = true;
    if (isEmployee && task.is_previous_task) {
      canEdit = await getPreviousTaskEditingEnabled();
    }


    res.status(200).json({
      task: { ...task, can_edit: canEdit },
    });


  } catch (error) {

    console.error(
      "Get task by ID error:",
      error
    );

    res.status(500).json({
      message: "Error fetching task",
      error: error.message,
    });

  }
};

const updateTask = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      title,
      status,
      priority,
      progress,
      remarks,
    } = req.body;

    // Check task exists
    const taskResult = await pool.query(
      `SELECT *,
         COALESCE(start_date, week_start::date, created_at::date) < CURRENT_DATE AS is_previous_task
       FROM tasks
       WHERE id = $1`,
      [id]
    );

    if (taskResult.rows.length === 0) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    const task = taskResult.rows[0];



    // Final status and progress calculate karo
    let finalStatus = status ?? task.status;

    let finalProgress =
      progress !== undefined
        ? Number(progress)
        : Number(task.progress || 0);

    if (finalStatus === "completed") {
      finalProgress = 100;
    } else if (finalProgress === 100) {
      finalStatus = "completed";
    }

    // Employee can update only their own task
    const isEmployee = String(req.user.role || "").toLowerCase() === "employee";
    const ownsTask = Number(task.assigned_to) === Number(req.user.id);

    if (isEmployee && !ownsTask) {
      return res.status(403).json({
        message: "You do not have permission to update this task",
      });
    }

    if (isEmployee && task.is_previous_task) {
      const previousTaskEditingEnabled =
        await getPreviousTaskEditingEnabled();

      if (!previousTaskEditingEnabled) {
        return res.status(403).json({
          message:
            "An administrator must enable editing for previous tasks.",
        });
      }
    }

    // Validate status
    const allowedStatuses = [
      "pending",
      "in_progress",
      "completed",
    ];

    if (
      status !== undefined &&
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        message: "Invalid task status",
      });
    }

    // Validate priority
    const allowedPriorities = [
      "low",
      "medium",
      "high",
      "urgent",
    ];

    if (
      priority !== undefined &&
      !allowedPriorities.includes(priority)
    ) {
      return res.status(400).json({
        message: "Invalid task priority",
      });
    }

    // Validate progress
    if (
      progress !== undefined &&
      (Number(progress) < 0 || Number(progress) > 100)
    ) {
      return res.status(400).json({
        message: "Progress must be between 0 and 100",
      });
    }

    const result = await pool.query(
      `UPDATE tasks
   SET title = $1,
       status = $2::varchar,
       priority = $3,
       progress = $4,
       remarks = COALESCE($5::text, remarks),
      end_date = CASE
  WHEN $2::varchar = 'completed'
    THEN COALESCE(end_date, CURRENT_DATE)
  ELSE end_date
END,
       updated_at = CURRENT_TIMESTAMP
   WHERE id = $6
   RETURNING *`,
      [
        title ?? task.title,
        finalStatus,
        priority ?? task.priority,
        finalProgress,
        remarks ?? task.remarks,
        id,
      ]
    );

    res.json({
      message: "Task updated successfully",
      task: result.rows[0],
    });

  } catch (error) {
    console.error("Update task error:", error);

    res.status(500).json({
      message: "Error updating task",
      error: error.message,
    });
  }
};


const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Delete only if this user created the task.
    const result = await pool.query(
      `DELETE FROM tasks
       WHERE id = $1 AND created_by = $2
       RETURNING id`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({
        message: "You can only delete tasks created by you.",
      });
    }

    return res.status(200).json({
      message: "Task deleted successfully.",
    });
  } catch (error) {
    console.error("Delete task error:", error);

    return res.status(500).json({
      message: "Failed to delete task.",
    });
  }
};

const getTasksByEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT
        t.*,
        assigned_user.name AS assigned_to_name,
        creator.name AS created_by_name,
        d.name AS department_name,
        p.name AS project_name
      FROM tasks t

      LEFT JOIN users assigned_user
        ON t.assigned_to = assigned_user.id

      LEFT JOIN users creator
        ON t.created_by = creator.id

      LEFT JOIN departments d
        ON t.department_id = d.id

      LEFT JOIN projects p
        ON t.project_id = p.id

      WHERE t.assigned_to = $1

      ORDER BY t.created_at DESC
      `,
      [id]
    );

    res.status(200).json({
      count: result.rows.length,
      tasks: result.rows,
    });

  } catch (error) {
    console.error(
      "Get employee tasks error:",
      error
    );

    res.status(500).json({
      message: "Failed to fetch employee tasks",
    });
  }
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  createTask,
  createTasksBulk,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  getTasksByEmployee,
};