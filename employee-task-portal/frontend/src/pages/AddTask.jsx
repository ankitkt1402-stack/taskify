import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./AddTask.css";



function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getWeekDays() {
  const today = new Date();
  const day = today.getDay();

  // Monday of the current week
  const monday = new Date(today);
  const diff = day === 0 ? -6 : 1 - day;
  monday.setDate(today.getDate() + diff);

  const days = [];

  for (let i = 0; i < 6; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);

    days.push({
      name: date.toLocaleDateString("en-US", {
        weekday: "long",
      }),
      date: formatLocalDate(date),
      tasks: [""],
    });
  }

  return days;
}

function getTaskDateKey(task) {
  const dateValue = task.start_date || task.week_start || task.created_at;
  if (!dateValue) return null;

  const dateString = String(dateValue);
  if (/^\d{4}-\d{2}-\d{2}/.test(dateString)) {
    return dateString.slice(0, 10);
  }

  const date = new Date(dateValue);
  return Number.isNaN(date.getTime()) ? null : formatLocalDate(date);
}


function AddTask() {

  const navigate = useNavigate();

  const [days, setDays] = useState(getWeekDays());
  const weekStart = days[0].date;
  const [existingTasks, setExistingTasks] = useState([]);
  const [existingTasksLoading, setExistingTasksLoading] = useState(true);
  const [existingTasksError, setExistingTasksError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchExistingTasks = async () => {
      try {
        let userId;
        try {
          userId = Number(
            JSON.parse(localStorage.getItem("user") || "{}").id
          );
        } catch {
          userId = Number.NaN;
        }

        if (!Number.isSafeInteger(userId) || userId <= 0) {
          throw new Error("Unable to identify the signed-in user.");
        }

        const response = await api.get("/api/weekly-report", {
          params: {
            week_start: weekStart,
            employee_id: userId,
          },
        });
        const tasks = response.data?.tasks;
        if (!Array.isArray(tasks)) {
          throw new Error("The server returned an invalid task list.");
        }

        if (active) {
          setExistingTasks(
            tasks.filter((task) => Number(task.assigned_to) === userId)
          );
        }
      } catch (requestError) {
        console.error("Error loading existing weekly tasks:", requestError);
        if (active) {
          setExistingTasksError(
            requestError.response?.data?.message ||
              requestError.message ||
              "Could not load your saved tasks for this week."
          );
        }
      } finally {
        if (active) {
          setExistingTasksLoading(false);
        }
      }
    };

    fetchExistingTasks();

    return () => {
      active = false;
    };
  }, [weekStart]);

  const existingTasksByDate = useMemo(() => {
    const tasksByDate = new Map();

    existingTasks.forEach((task) => {
      const dateKey = getTaskDateKey(task);
      if (!dateKey) return;

      const dayTasks = tasksByDate.get(dateKey) || [];
      dayTasks.push(task);
      tasksByDate.set(dateKey, dayTasks);
    });

    return tasksByDate;
  }, [existingTasks]);

  const priority = "medium";

  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");


  // =========================================
  // CHANGE TASK
  // =========================================

  const handleTaskChange = (
    dayIndex,
    taskIndex,
    value
  ) => {

    setDays((prevDays) => {

      const updatedDays = [...prevDays];

      updatedDays[dayIndex].tasks[taskIndex] =
        value;

      return updatedDays;
    });
  };


  // =========================================
  // ADD ANOTHER TASK
  // =========================================

  const addTask = (dayIndex) => {
  setDays((prevDays) =>
    prevDays.map((day, index) =>
      index === dayIndex
        ? {
            ...day,
            tasks: [...day.tasks, ""],
          }
        : day
    )
  );
};


  // =========================================
  // REMOVE TASK
  // =========================================

  const removeTask = (
    dayIndex,
    taskIndex
  ) => {

    setDays((prevDays) => {

      const updatedDays = [...prevDays];

      // At least one input should remain
      if (
        updatedDays[dayIndex].tasks.length === 1
      ) {
        updatedDays[dayIndex].tasks[0] = "";
      } else {
        updatedDays[dayIndex].tasks.splice(
          taskIndex,
          1
        );
      }

      return updatedDays;
    });
  };


  // =========================================
  // SAVE WEEKLY TASKS
  // =========================================

  const handleSubmit = async (e) => {

    e.preventDefault();

    setMessage("");
    setError("");

    setLoading(true);

    try {

      const token =
        localStorage.getItem("token");

      if (!token) {
        throw new Error(
          "Your session has expired. Please log in again."
        );
      }

      const tasksToSave = days.flatMap((day) =>
        day.tasks
          .map((taskTitle) => taskTitle.trim())
          .filter(Boolean)
          .map((title) => ({
            title,
            description: "",
            priority,
            start_date: day.date,
          }))
      );

      if (tasksToSave.length === 0) {

        setError(
          "Please enter at least one task."
        );

        return;
      }

      const response = await api.post(
        "/api/tasks/bulk",
        { tasks: tasksToSave },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setMessage(
        `${response.data.count} task(s) saved successfully!`
      );


      // Go to tasks after save
      setTimeout(() => {

        navigate("/tasks");

      }, 1000);


    } catch (error) {

      console.error(
        "Weekly task error:",
        error
      );

      setError(
        error.response?.data?.message ||
        error.message ||
        "Failed to create tasks"
      );

    } finally {

      setLoading(false);

    }
  };


  return (

    <div className="weekly-task-page">

      <div className="weekly-task-card">


        {/* BACK */}

        <button
          className="back-button"
          onClick={() =>
            navigate("/tasks")
          }
        >
          ← Back to Tasks
        </button>


        {/* HEADER */}

        <h1>Weekly Tasks</h1>

        <p className="subtitle">
          Add your tasks from Monday to Saturday.
        </p>


        {/* WEEK INFO */}

        <div className="week-info">

          <strong>
            Monday → Saturday
          </strong>

          <span>
            Sunday is a holiday
          </span>

        </div>


        {/* SUCCESS */}

        {message && (

          <div className="success-message">
            {message}
          </div>

        )}


        {/* ERROR */}

        {error && (

          <div className="error-message">
            {error}
          </div>

        )}

        {existingTasksLoading && (
          <p className="existing-tasks-loading" role="status">
            Loading saved tasks for this week…
          </p>
        )}

        {existingTasksError && (
          <div className="error-message" role="alert">
            {existingTasksError}
          </div>
        )}


        


        {/* DAYS */}

        <form onSubmit={handleSubmit}>

          {days.map(
            (day, dayIndex) => (

              <div
                className="day-card"
                key={day.date}
              >

                {/* DAY HEADER */}

                <div className="day-header">

                  <div>

                    <h3>
                      {day.name}
                    </h3>

                    <span>
                      {new Date(
                        day.date
                      ).toLocaleDateString(
                        "en-IN",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </span>

                  </div>

                </div>

                {existingTasksByDate.has(day.date) && (
                  <div className="existing-day-tasks">
                    <h4>Saved tasks for this day</h4>
                    <ul>
                      {existingTasksByDate.get(day.date).map((task) => (
                        <li key={task.id}>
                          <span>{task.title}</span>
                          <span className="existing-task-status">
                            {String(task.status || "pending")
                              .replace(/[_-]+/g, " ")
                              .replace(/\b\w/g, (char) => char.toUpperCase())}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* TASK INPUTS */}

                <div className="day-tasks">

                  {day.tasks.map(
                    (task, taskIndex) => (

                      <div
                        className="task-input-row"
                        key={taskIndex}
                      >

                        <span className="bullet">
                          •
                        </span>

                        <input
                          type="text"
                          value={task}
                          onChange={(e) =>
                            handleTaskChange(
                              dayIndex,
                              taskIndex,
                              e.target.value
                            )
                          }
                          placeholder="Enter task..."
                        />


                        {/* DELETE TASK */}

                        {day.tasks.length > 1 && (

                          <button
                            type="button"
                            className="remove-task"
                            onClick={() =>
                              removeTask(
                                dayIndex,
                                taskIndex
                              )
                            }
                          >
                            ×
                          </button>

                        )}

                      </div>

                    )
                  )}

                </div>


                {/* ADD ANOTHER */}

          <button
  type="button"
  className="add-another-task"
  onClick={() => addTask(dayIndex)}
>
  + Add another task
</button>

              </div>

            )
          )}


          {/* SAVE */}

          <button
            type="submit"
            className="save-weekly-task"
            disabled={loading}
          >

            {loading
              ? "Saving Tasks..."
              : "Save Weekly Tasks"}

          </button>

        </form>

      </div>

    </div>
  );
}

export default AddTask;