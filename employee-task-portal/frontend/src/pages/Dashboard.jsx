
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Moon,
  Sun,
  ClipboardList,
  Clock3,
  CircleCheck,
  Plus,
  CalendarDays,
  ChartNoAxesColumn,
  ArrowRight,
  X,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import api from "../services/api";
import { useTheme } from "@/lib/theme";
import { LumaLoader } from "@/components/ui/LumaLoader";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "./Dashboard.css";

const normalizeStatus = (value) =>
  String(value || "pending")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value).slice(0, 10);
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function Dashboard() {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState("");
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [taskError, setTaskError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [loggedUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  });

  const role = String(loggedUser.role || "employee").toLowerCase();
  const isAdmin = role === "admin";

  const authConfig = useCallback(() => {
    const token = localStorage.getItem("token");
    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  }, []);

  const handleUnauthorized = useCallback(
    (error) => {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
        return true;
      }
      return false;
    },
    [navigate]
  );

  const fetchUsers = useCallback(async () => {
    try {
      const response = await api.get("/api/users", authConfig());
      setUsers(Array.isArray(response.data.users) ? response.data.users : []);
    } catch (error) {
      if (!handleUnauthorized(error)) {
        console.error("Error loading users:", error);
      }
    }
  }, [authConfig, handleUnauthorized]);

  const fetchTasks = useCallback(async () => {
    setLoadingTasks(true);
    setTaskError("");

    try {
      const response = await api.get("/api/tasks", authConfig());
      setTasks(Array.isArray(response.data.tasks) ? response.data.tasks : []);
    } catch (error) {
      if (!handleUnauthorized(error)) {
        console.error("Error loading tasks:", error);
        setTaskError(
          error.response?.data?.message || "Failed to load tasks."
        );
      }
    } finally {
      setLoadingTasks(false);
    }
  }, [authConfig, handleUnauthorized]);

  const refreshDashboard = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchUsers(), fetchTasks()]);
    setRefreshing(false);
  }, [fetchUsers, fetchTasks]);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    fetchUsers();
    fetchTasks();
  }, [navigate, fetchUsers, fetchTasks]);

  const taskStats = useMemo(() => {
    const stats = {
      total: tasks.length,
      pending: 0,
      inProgress: 0,
      completed: 0,
    };

    tasks.forEach((task) => {
      const status = normalizeStatus(task.status);

      if (status === "pending") {
        stats.pending += 1;
      } else if (
        status === "in_progress" ||
        status === "inprogress"
      ) {
        stats.inProgress += 1;
      } else if (status === "completed") {
        stats.completed += 1;
      }
    });

    return stats;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (selectedFilter === "" || selectedFilter === "all") {
      return tasks;
    }

    return tasks.filter((task) => {
      const status = normalizeStatus(task.status);

      if (selectedFilter === "in_progress") {
        return status === "in_progress" || status === "inprogress";
      }

      return status === selectedFilter;
    });
  }, [tasks, selectedFilter]);

  const priorityChartData = useMemo(() => {
    const counts = { High: 0, Medium: 0, Low: 0 };

    tasks.forEach((task) => {
      const priority = String(task.priority || "medium").toLowerCase();
      const label = priority.charAt(0).toUpperCase() + priority.slice(1);
      const priorityLabel = Object.hasOwn(counts, label) ? label : "Medium";
      counts[priorityLabel] += 1;
    });

    return Object.entries(counts).map(([priority, count]) => ({
      priority,
      count,
    }));
  }, [tasks]);

  const statusChartData = [
    { name: "Pending", value: taskStats.pending, color: "#d9912b" },
    { name: "In Progress", value: taskStats.inProgress, color: "#159c95" },
    { name: "Completed", value: taskStats.completed, color: "#3978c5" },
  ];

  const filterTitle = {
    all: "All Tasks",
    pending: "Pending Tasks",
    in_progress: "In-Progress Tasks",
    completed: "Completed Tasks",
  };

  const statCards = [
    {
      title: "Total Employees",
      value: users.length,
      icon: Users,
      color: "blue",
      filter: null,
    },
    {
      title: "All Tasks",
      value: taskStats.total,
      icon: ClipboardList,
      color: "purple",
      filter: "all",
    },
    {
      title: "Pending Tasks",
      value: taskStats.pending,
      icon: Clock3,
      color: "orange",
      filter: "pending",
    },
    {
      title: "Completed Tasks",
      value: taskStats.completed,
      icon: CircleCheck,
      color: "green",
      filter: "completed",
    },
  ];

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div className="dashboard-heading">
          <h1>Dashboard</h1>
          <p>Track team activity, tasks, and work reports in one place.</p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="icon-action-btn"
            onClick={refreshDashboard}
            disabled={refreshing}
            aria-label="Refresh dashboard"
            title="Refresh dashboard"
          >
            <RefreshCw size={17} className={refreshing ? "spin-icon" : ""} />
          </button>

          <button
            type="button"
            className="icon-action-btn"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to Light Mode" : "Switch to Night Mode"}
            title={isDark ? "Switch to Light Mode" : "Switch to Night Mode"}
          >
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button
            type="button"
            className="add-task-header-btn"
            onClick={() => navigate("/add-task")}
          >
            <Plus size={17} />
            Add Task
          </button>
        </div>
      </header>

      <section className="welcome-banner">
        <div className="welcome-content">
          <span className="welcome-label">YOUR WORKSPACE</span>
          <h2>Welcome back, {loggedUser.name || "User"}</h2>
          <p>
            {isAdmin
              ? "Manage accounts, monitor tasks, and review company reports."
              : role === "manager"
                ? "Monitor your work and stay up to date with team activity."
                : "Keep your tasks organized and make progress every day."}
          </p>
        </div>
        <div className="welcome-icon">
          <ClipboardList size={42} strokeWidth={1.6} />
        </div>
      </section>

      <section className="stats-grid" aria-label="Dashboard statistics">
        {statCards.map(({ title, value, icon: Icon, color, filter }) => (
          <button
            type="button"
            key={title}
            className={[
              "stat-card",
              `stat-${color}`,
              filter && selectedFilter === filter ? "active" : "",
              filter ? "stat-card-clickable" : "",
            ].join(" ")}
            onClick={() => filter && setSelectedFilter(filter)}
            disabled={!filter}
            aria-pressed={filter ? selectedFilter === filter : undefined}
          >
            <span className="stat-icon">
              <Icon size={23} strokeWidth={1.9} />
            </span>
            <span className="stat-copy">
              <span className="stat-title">{title}</span>
              <strong className="stat-number">{value}</strong>
            </span>
            {filter && <ArrowRight className="stat-arrow" size={17} />}
          </button>
        ))}
      </section>

      <section className="dashboard-charts" aria-label="Task visualizations">
        <article className="dashboard-chart-panel">
          <div className="dashboard-chart-heading">
            <div>
              <h2>Task status</h2>
              <p>Current distribution across all tasks</p>
            </div>
            <strong>{taskStats.total}</strong>
          </div>
          {loadingTasks ? (
            <LumaLoader text="Loading chart..." />
          ) : taskError ? (
            <p className="dashboard-chart-empty">Task data is unavailable.</p>
          ) : taskStats.total === 0 ? (
            <p className="dashboard-chart-empty">No task data to display yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={statusChartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={66}
                  outerRadius={94}
                  paddingAngle={4}
                  stroke="none"
                >
                  {statusChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    borderColor: isDark ? "#344054" : "#d8dee8",
                    backgroundColor: isDark ? "#151b24" : "#ffffff",
                    color: isDark ? "#eef2f6" : "#172b4d",
                  }}
                />
                <Legend verticalAlign="bottom" iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          )}
        </article>

        <article className="dashboard-chart-panel">
          <div className="dashboard-chart-heading">
            <div>
              <h2>Tasks by priority</h2>
              <p>Distribution across priority levels</p>
            </div>
          </div>
          {loadingTasks ? (
            <LumaLoader text="Loading chart..." />
          ) : taskError ? (
            <p className="dashboard-chart-empty">Task data is unavailable.</p>
          ) : taskStats.total === 0 ? (
            <p className="dashboard-chart-empty">No task data to display yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={priorityChartData} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={isDark ? "#2b3441" : "#e8edf2"} vertical={false} />
                <XAxis
                  dataKey="priority"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? "#aab5c4" : "#667085", fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? "#aab5c4" : "#667085", fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    borderColor: isDark ? "#344054" : "#d8dee8",
                    backgroundColor: isDark ? "#151b24" : "#ffffff",
                    color: isDark ? "#eef2f6" : "#172b4d",
                  }}
                />
                <Bar dataKey="count" name="Tasks" fill="#159c95" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </article>
      </section>

      {selectedFilter !== "" && (
        <section className="filtered-tasks-section">
          <div className="task-filter-heading">
            <div>
              <span className="eyebrow">TASK OVERVIEW</span>
              <h2>{filterTitle[selectedFilter] || "Tasks"}</h2>
            </div>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setSelectedFilter("")}
            >
              Clear filter
              <X size={15} />
            </button>
          </div>

          {loadingTasks ? (
            <LumaLoader text="Loading tasks..." />
          ) : taskError ? (
            <div className="error-box">
              <AlertCircle size={18} />
              {taskError}
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="empty-box">
              <ClipboardList size={30} />
              <h3>No tasks found</h3>
              <p>There are no tasks in this category right now.</p>
            </div>
          ) : (
            <div className="filtered-task-list">
              {filteredTasks.map((task) => (
                <article className="filtered-task-card" key={task.id}>
                  <div className="filtered-task-main">
                    <h3>{task.title || "Untitled task"}</h3>
                    <p>{task.description || "No description provided."}</p>
                  </div>
                  <div className="filtered-task-meta">
                    <span className={`status-badge status-${normalizeStatus(task.status)}`}>
                      {String(task.status || "Pending").replace(/_/g, " ")}
                    </span>
                    <span>Priority: {task.priority || "Normal"}</span>
                    <span>Due: {formatDate(task.due_date || task.end_date)}</span>
                  </div>
                  <button
                    type="button"
                    className="text-action-btn"
                    onClick={() => navigate(`/tasks/${task.id}`)}
                  >
                    View task <ArrowRight size={15} />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="recent-tasks">
        <div className="recent-header">
          <div>
                        <h2>Task Management & Reports</h2>
            <p>Open tasks, create work items, or review your reports.</p>
          </div>
          </div>

        <div className="task-management-cards">
          <article className="management-card">
            <div className="management-icon management-blue">
              <ClipboardList size={24} />
            </div>
            <h3>All Tasks</h3>
            <p>Browse and track tasks available to your account.</p>
            <button type="button" onClick={() => navigate("/tasks")}>
              View tasks <ArrowRight size={16} />
            </button>
          </article>

          <article className="management-card">
            <div className="management-icon management-purple">
              <Plus size={24} />
            </div>
            <h3>Create Task</h3>
            <p>Create a new task and record your work.</p>
            <button type="button" onClick={() => navigate("/add-task")}>
              Add task <ArrowRight size={16} />
            </button>
          </article>

          <article className="management-card">
            <div className="management-icon management-orange">
              <ChartNoAxesColumn size={24} />
            </div>
            <h3>Weekly Report</h3>
            <p>Review the Monday-to-Saturday work cycle.</p>
            <button type="button" onClick={() => navigate("/weekly-report")}>
              View report <ArrowRight size={16} />
            </button>
          </article>

          <article className="management-card">
            <div className="management-icon management-green">
              <CalendarDays size={24} />
            </div>
            <h3>Monthly Report</h3>
            <p>Review monthly work and available report exports.</p>
            <button type="button" onClick={() => navigate("/monthly-report")}>
              View report <ArrowRight size={16} />
            </button>
          </article>
        </div>
      </section>

      <footer className="dashboard-footer">
        <span>Employee Task Portal</span>
        <span>Signed in as {loggedUser.name || "User"}</span>
        </footer>
    </main>
  );
}

export default Dashboard;
