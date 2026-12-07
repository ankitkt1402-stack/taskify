
const pool = require("../config/db");

// ============================================
// Helper: Calculate Monday to Saturday
// ============================================
const getWeekRange = (inputDate = new Date()) => {
  let year;
  let month;
  let day;

  if (typeof inputDate === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(inputDate);

    if (!match) {
      throw new Error("Invalid date format. Use YYYY-MM-DD");
    }

    year = Number(match[1]);
    month = Number(match[2]);
    day = Number(match[3]);

    const validationDate = new Date(
      Date.UTC(year, month - 1, day)
    );

    if (
      validationDate.getUTCFullYear() !== year ||
      validationDate.getUTCMonth() !== month - 1 ||
      validationDate.getUTCDate() !== day
    ) {
      throw new Error("Invalid calendar date");
    }
  } else {
    // Use local calendar date to determine today's date.
    year = inputDate.getFullYear();
    month = inputDate.getMonth() + 1;
    day = inputDate.getDate();
  }

  const monday = new Date(Date.UTC(year, month - 1, day));

  const weekday = monday.getUTCDay();
  const daysFromMonday = weekday === 0 ? -6 : 1 - weekday;

  monday.setUTCDate(monday.getUTCDate() + daysFromMonday);

  const saturday = new Date(monday);
  saturday.setUTCDate(saturday.getUTCDate() + 5);

  const formatDate = (date) =>
    `${date.getUTCFullYear()}-${String(
      date.getUTCMonth() + 1
    ).padStart(2, "0")}-${String(
      date.getUTCDate()
    ).padStart(2, "0")}`;

  return {
    week_start: formatDate(monday),
    week_end: formatDate(saturday),
  };
};

// ============================================
// Helper: Get employee tasks for a week
// ============================================
const getTasksForWeek = async (employeeId, week_start, week_end) => {
  const taskOwnerFilter =
    employeeId === null ? "" : "AND t.assigned_to = $1";
  const weekStartParameter = employeeId === null ? "$1" : "$2";
  const weekEndParameter = employeeId === null ? "$2" : "$3";
  const values =
    employeeId === null
      ? [week_start, week_end]
      : [employeeId, week_start, week_end];

  const result = await pool.query(
    ` 
      SELECT
        t.id,
        t.title,
        t.description,
        t.status,
        t.progress,
        t.priority,
        t.start_date,
        t.end_date,
        t.remarks,
        t.week_start,
        t.week_end,
        t.created_at,
        t.assigned_to,
        assigned_user.name AS assigned_to_name
      FROM tasks t
      LEFT JOIN users assigned_user ON assigned_user.id = t.assigned_to
      WHERE 1 = 1
        ${taskOwnerFilter}
        AND COALESCE(t.start_date, t.week_start::date, t.created_at::date) >= ${weekStartParameter}::date
        AND COALESCE(t.start_date, t.week_start::date, t.created_at::date) < (${weekEndParameter}::date + INTERVAL '1 day')
      ORDER BY COALESCE(t.start_date, t.week_start::date, t.created_at::date) ASC, t.created_at ASC
    `,
    values
  );

  return result.rows;
};

// ============================================
// GET: Weekly Task Report
// ============================================
const getWeeklyReport = async (req, res) => {
  try {
    const isAdmin = String(req.user.role || "").toLowerCase() === "admin";
    let employeeId = req.user.id;

    if (isAdmin) {
      const requestedEmployeeId = req.query.employee_id;
      if (!requestedEmployeeId || requestedEmployeeId === "all") {
        employeeId = null;
      } else {
        const parsedEmployeeId = Number(requestedEmployeeId);
        if (!Number.isInteger(parsedEmployeeId) || parsedEmployeeId <= 0) {
          return res.status(400).json({
            message: "Invalid employee_id.",
          });
        }
        employeeId = parsedEmployeeId;
      }
    }

    // If week_start is provided, use that selected week.
    // Otherwise, use the current local calendar week.
    const selectedDate = req.query.week_start || new Date();

    let week_start;
    let week_end;

    try {
      ({ week_start, week_end } = getWeekRange(selectedDate));
    } catch (error) {
      return res.status(400).json({
        message: "Invalid week_start date. Use YYYY-MM-DD",
      });
    }
    const tasks = await getTasksForWeek(
      employeeId,
      week_start,
      week_end
    );

    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
      (task) => task.status === "completed"
    ).length;

    const pendingTasks = tasks.filter(
      (task) => task.status === "pending"
    ).length;

    const inProgressTasks = tasks.filter(
      (task) => task.status === "in_progress"
    ).length;

    const averageProgress =
      totalTasks > 0
        ? tasks.reduce(
          (sum, task) => sum + Number(task.progress || 0),
          0
        ) / totalTasks
        : 0;

    return res.json({
      week_start,
      week_end,
      total_tasks: totalTasks,
      completed_tasks: completedTasks,
      pending_tasks: pendingTasks,
      in_progress_tasks: inProgressTasks,
      average_progress: Number(averageProgress.toFixed(2)),
      tasks,
    });
  } catch (error) {
    console.error("Weekly report error:", error);

    return res.status(500).json({
      message: "Failed to generate weekly report",
    });
  }
};

// ============================================
// POST: Submit Weekly Report
// ============================================
const submitWeeklyReport = async (req, res) => {
  try {
    const employeeId = req.user.id;
    const { employee_remarks } = req.body;

    // Use the same week calculation as the GET API.
    const { week_start, week_end } = getWeekRange();

    // Find employee's manager.
    const managerResult = await pool.query(
      `
        SELECT manager_id
        FROM users
        WHERE id = $1
      `,
      [employeeId]
    );

    if (managerResult.rows.length === 0) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    const managerId = managerResult.rows[0].manager_id;

    // Fetch tasks for the same Monday-to-Saturday period.
    const tasks = await getTasksForWeek(
      employeeId,
      week_start,
      week_end
    );

    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
      (task) => task.status === "completed"
    ).length;

    const pendingTasks = tasks.filter(
      (task) => task.status === "pending"
    ).length;

    const inProgressTasks = tasks.filter(
      (task) => task.status === "in_progress"
    ).length;

    const averageProgress =
      totalTasks > 0
        ? tasks.reduce(
          (sum, task) => sum + Number(task.progress || 0),
          0
        ) / totalTasks
        : 0;

    // Save report in PostgreSQL.
    const result = await pool.query(
      `
        INSERT INTO weekly_reports (
          employee_id,
          manager_id,
          week_start,
          week_end,
          total_tasks,
          completed_tasks,
          in_progress_tasks,
          pending_tasks,
          average_progress,
          employee_remarks,
          status,
          submitted_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
          'submitted',
          CURRENT_TIMESTAMP
        )
        RETURNING *
      `,
      [
        employeeId,
        managerId,
        week_start,
        week_end,
        totalTasks,
        completedTasks,
        inProgressTasks,
        pendingTasks,
        Number(averageProgress.toFixed(2)),
        employee_remarks || null,
      ]
    );

    return res.status(201).json({
      message: "Weekly report submitted successfully",
      report: result.rows[0],
    });
  } catch (error) {
    console.error("Submit weekly report error:", error);

    return res.status(500).json({
      message: "Failed to submit weekly report",
    });
  }
};

module.exports = {
  getWeeklyReport,
  submitWeeklyReport,
};
