
import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { LumaLoader } from "@/components/ui/LumaLoader";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "./WeeklyReport.css";

const EMPTY_TASKS = [];

// Format a date without timezone shifting.
// Handles both YYYY-MM-DD strings and Date objects.

function formatDate(dateValue) {
  if (!dateValue) return "—";

  // Date-only string: preserve the original calendar date.
  if (
    typeof dateValue === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
  ) {
    return dateValue;
  }

  // Timestamp: convert to the browser's local date.
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getTaskDate(task) {
  return task.start_date || task.week_start || task.created_at;
}


// Return Monday of the selected week using local calendar dates.
function getMonday(date = new Date()) {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);

  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));

  return formatDate(d);
}

// Shift between weeks without UTC conversion.
function shiftWeek(dateString, amount) {
  const [year, month, day] = dateString.split("-").map(Number);

  const date = new Date(year, month - 1, day, 12);
  date.setDate(date.getDate() + amount * 7);

  return formatDate(date);
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
}

function WeeklyReport() {
  const [currentUser] = useState(getCurrentUser);
  const isAdmin = String(currentUser?.role || "").toLowerCase() === "admin";
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [weekStart, setWeekStart] = useState(() => getMonday());
  const [users, setUsers] = useState([]);
  const [usersError, setUsersError] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("all");
  const tasks = report?.tasks ?? EMPTY_TASKS;

  const fetchReport = useCallback(async (selectedWeek, employeeFilter) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/api/weekly-report", {
        params: {
          week_start: selectedWeek,
          ...(isAdmin ? { employee_id: employeeFilter } : {}),
        },
      });

      setReport(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load weekly report. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchReport(weekStart, selectedEmployee);
  }, [weekStart, selectedEmployee, fetchReport]);

  useEffect(() => {
    if (!isAdmin) return undefined;

    let active = true;
    api.get("/api/users")
      .then((response) => {
        if (active) {
          setUsers(Array.isArray(response.data.users) ? response.data.users : []);
        }
      })
      .catch((requestError) => {
        console.error("Error loading report employee filter:", requestError);
        if (active) {
          setUsersError(
            requestError.response?.data?.message ||
              "Could not load the employee list."
          );
        }
      });

    return () => {
      active = false;
    };
  }, [isAdmin]);

  const changeWeek = (amount) => {
    setWeekStart((current) => shiftWeek(current, amount));
  };

  const goToCurrentWeek = () => {
    setWeekStart(getMonday());
  };

  const dailyTaskData = useMemo(() => {
    const [year, month, day] = weekStart.split("-").map(Number);
    const days = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(year, month - 1, day + index, 12);
      return {
        date: formatDate(date),
        day: date.toLocaleDateString("en-US", { weekday: "short" }),
        pending: 0,
        inProgress: 0,
        completed: 0,
      };
    });
    const rowsByDate = new Map(days.map((row) => [row.date, row]));

    tasks.forEach((task) => {
      const row = rowsByDate.get(formatDate(getTaskDate(task)));
      if (!row) return;

      const status = String(task.status || "pending")
        .toLowerCase()
        .replace(/[\s-]+/g, "_");
      if (status === "completed") row.completed += 1;
      else if (status === "in_progress" || status === "inprogress") {
        row.inProgress += 1;
      } else row.pending += 1;
    });

    return days;
  }, [tasks, weekStart]);

  return (
    <div className="weekly-report-page">
      <div className="weekly-report-header">
        <div className="weekly-report-heading">
          <h1>Weekly Task Report</h1>
          <p>Monday to Saturday task summary</p>

          <p className="weekly-date-range">
            <strong>Week:</strong>{" "}
            {report?.week_start || weekStart} to{" "}
            {report?.week_end || "—"}
          </p>
        </div>

        <div className="weekly-report-actions">
          {isAdmin && (
            <label className="weekly-employee-filter">
              <span>Employee</span>
              <select
                value={selectedEmployee}
                onChange={(event) => setSelectedEmployee(event.target.value)}
                aria-label="Filter weekly report by employee"
              >
                <option value="all">All employees</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name || user.email || `Employee ${user.id}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            onClick={() => changeWeek(-1)}
            disabled={loading}
          >
            ← Previous Week
          </button>

          <button
            type="button"
            onClick={goToCurrentWeek}
            disabled={loading}
          >
            Current Week
          </button>

          <button
            type="button"
            onClick={() => changeWeek(1)}
            disabled={loading}
          >
            Next Week →
          </button>

          <button
            type="button"
            onClick={() => fetchReport(weekStart, selectedEmployee)}
            disabled={loading}
          >
            Refresh
          </button>
        </div>
      </div>

      {usersError && (
        <div className="report-error" role="alert">
          {usersError}
        </div>
      )}

      {error && (
        <div className="report-error" role="alert">
          {error}
          <button
            type="button"
            onClick={() => fetchReport(weekStart, selectedEmployee)}
          >
            Retry
          </button>
        </div>
      )}

      {loading && !report ? (
        <LumaLoader text="Loading weekly report..." />
      ) : (
        <>
          {loading && (
            <p className="weekly-report-refreshing" role="status">
              Loading selected week…
            </p>
          )}

          <div className="weekly-report-summary">
            <div className="weekly-summary-card">
              <span>Total Tasks</span>
              <h2>{report?.total_tasks ?? 0}</h2>
            </div>

            <div className="weekly-summary-card">
              <span>Completed</span>
              <h2>{report?.completed_tasks ?? 0}</h2>
            </div>

            <div className="weekly-summary-card">
              <span>Pending</span>
              <h2>{report?.pending_tasks ?? 0}</h2>
            </div>

            <div className="weekly-summary-card">
              <span>In Progress</span>
              <h2>{report?.in_progress_tasks ?? 0}</h2>
            </div>
          </div>

          <section className="weekly-activity-card">
            <div className="report-chart-heading">
              <div>
                <h2>Tasks by day</h2>
                <p>Daily task count split by status</p>
              </div>
            </div>
            {tasks.length === 0 ? (
              <p className="report-chart-empty">No task activity to chart for this week.</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={dailyTaskData} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="var(--portal-border)" vertical={false} />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                  <Tooltip labelFormatter={(label, payload) => payload?.[0]?.payload?.date || label} />
                  <Legend verticalAlign="bottom" iconType="circle" />
                  <Bar dataKey="completed" name="Completed" stackId="status" fill="#3978c5" />
                  <Bar dataKey="inProgress" name="In Progress" stackId="status" fill="#159c95" />
                  <Bar dataKey="pending" name="Pending" stackId="status" fill="#d9912b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </section>

          <div className="weekly-progress-card">
            <h2>Average Performance</h2>

            <div className="weekly-progress-track">
              <div
                className="weekly-progress-fill"
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(
                      0,
                      Number(report?.average_progress || 0)
                    )
                  )}%`,
                }}
              />
            </div>

            <p>
              {Number(report?.average_progress || 0).toFixed(2)}%
            </p>
          </div>

          <div className="weekly-report-table-section">
            <h2>Task Details</h2>

            {tasks.length === 0 ? (
              <p className="report-empty">
                No tasks found for this week.
              </p>
            ) : (
              <div className="report-table-wrapper">
                <table
                  className={`weekly-report-table${isAdmin ? " weekly-report-table-admin" : ""}`}
                >
                  <thead>
                    <tr>
                      {isAdmin && <th>Employee</th>}
                      <th>Task</th>
                      <th>Description</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Progress</th>
                      <th>Start Date</th>
                      <th>End Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {tasks.map((task) => (
                      <tr key={task.id}>
                        {isAdmin && (
                          <td>{task.assigned_to_name || "Unknown employee"}</td>
                        )}
                        <td>{task.title}</td>
                        <td>{task.description || "—"}</td>
                        <td>{task.priority || "Normal"}</td>
                        <td>
                          {(task.status || "pending")
                            .replaceAll("_", " ")
                            .replace(/\b\w/g, (char) =>
                              char.toUpperCase()
                            )}
                        </td>
                        <td>
                          {Number(task.progress || 0)}%
                        </td>
                        <td>{formatDate(getTaskDate(task))}</td>
                        <td>{formatDate(task.end_date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default WeeklyReport;
