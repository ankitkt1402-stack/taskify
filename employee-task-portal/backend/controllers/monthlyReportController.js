
const pool = require("../config/db");

// GET /api/monthly-report?month=2026-10
const getMonthlyReport = async (req, res) => {
  try {
    const employeeId = req.user.id;
    const month = req.query.month;

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || "")) {
      return res.status(400).json({
        message: "Month must be in YYYY-MM format",
      });
    }

    // Existing saved monthly report entries
    const result = await pool.query(
      `SELECT
         id,
         report_date,
         work_description,
         project_learning,
         leave_comp_off,
         hours
       FROM monthly_report_entries
       WHERE employee_id = $1
         AND report_date >= ($2 || '-01')::date
         AND report_date < (($2 || '-01')::date + INTERVAL '1 month')
       ORDER BY report_date`,
      [employeeId, month]
    );

    // Tasks from Weekly Report, grouped by their start date
    const taskResult = await pool.query(
  `SELECT
      TO_CHAR(start_date::date, 'YYYY-MM-DD') AS task_date,
      STRING_AGG(
        DISTINCT '• ' || title,
        E'\\n'
        ORDER BY '• ' || title
      ) AS task_work_description
   FROM tasks
   WHERE assigned_to = $1
     AND start_date >= ($2 || '-01')::date
     AND start_date < (($2 || '-01')::date + INTERVAL '1 month')
   GROUP BY start_date::date
   ORDER BY start_date::date`,
  [employeeId, month]
);

console.log("Employee ID:", employeeId);
console.log("Tasks found for monthly report:", taskResult.rows);

    res.json({
      month,
      entries: result.rows,
      tasksByDate: taskResult.rows.map((task) => ({
        task_date: task.task_date,
        task_work_description: task.task_work_description || "",
      })),
    });
  } catch (error) {
    console.error("Get monthly report error:", error);
    res.status(500).json({
      message: "Failed to load monthly report",
    });
  }
};

// POST /api/monthly-report
const saveMonthlyEntry = async (req, res) => {
  try {
    const employeeId = req.user.id;

    const {
      report_date,
      work_description,
      project_learning,
      leave_comp_off,
      hours,
    } = req.body;

    if (
      !report_date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(report_date) ||
      Number.isNaN(Date.parse(report_date))
    ) {
      return res.status(400).json({
        message: "A valid report date is required",
      });
    }

    const parsedHours = Number(hours ?? 0);

    if (
      !Number.isFinite(parsedHours) ||
      parsedHours < 0 ||
      parsedHours > 24
    ) {
      return res.status(400).json({
        message: "Hours must be between 0 and 24",
      });
    }

    const result = await pool.query(
      `INSERT INTO monthly_report_entries (
         employee_id,
         report_date,
         work_description,
         project_learning,
         leave_comp_off,
         hours,
         updated_at
       )
       VALUES ($1, $2::date, $3, $4, $5, $6, CURRENT_TIMESTAMP)
       ON CONFLICT (employee_id, report_date)
       DO UPDATE SET
         work_description = EXCLUDED.work_description,
         project_learning = EXCLUDED.project_learning,
         leave_comp_off = EXCLUDED.leave_comp_off,
         hours = EXCLUDED.hours,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [
        employeeId,
        report_date,
        work_description || null,
        project_learning || null,
        leave_comp_off || null,
        parsedHours,
      ]
    );

    res.status(200).json({
      message: "Monthly report entry saved successfully",
      entry: result.rows[0],
    });
  } catch (error) {
    console.error("Save monthly report error:", error);
    res.status(500).json({
      message: "Failed to save monthly report entry",
    });
  }
};

module.exports = {
  getMonthlyReport,
  saveMonthlyEntry,
};