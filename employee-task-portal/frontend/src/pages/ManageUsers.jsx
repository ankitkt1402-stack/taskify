import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Trash2, UserPlus } from "lucide-react";
import api from "../services/api";

function readCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
}

function formatCreatedAt(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

export default function ManageUsers() {
  const [currentUser] = useState(readCurrentUser);
  const isAdmin = String(currentUser?.role || "").toLowerCase() === "admin";
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [allowPreviousTaskEdits, setAllowPreviousTaskEdits] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchUsers = useCallback(async () => {
      const token = localStorage.getItem("token");
      const response = await api.get("/api/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      return Array.isArray(response.data.users) ? response.data.users : [];
  }, []);

  const fetchSettings = useCallback(async () => {
    const token = localStorage.getItem("token");
    const response = await api.get("/api/settings/previous-task-edits", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (typeof response.data.enabled !== "boolean") {
      throw new Error("The server returned an invalid setting value.");
    }

    return response.data.enabled;
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      setUsers(await fetchUsers());
    } catch (requestError) {
      console.error("Error loading users:", requestError);
      setError(
        requestError.response?.data?.message ||
          "Could not load employee accounts."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    fetchUsers()
      .then((loadedUsers) => {
        if (active) setUsers(loadedUsers);
      })
      .catch((requestError) => {
        console.error("Error loading users:", requestError);
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Could not load employee accounts."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchUsers]);

  useEffect(() => {
    let active = true;

    fetchSettings()
      .then((enabled) => {
        if (active) setAllowPreviousTaskEdits(enabled);
      })
      .catch((requestError) => {
        console.error("Error loading task editing setting:", requestError);
        if (active) {
          setSettingsError(
            requestError.response?.data?.message ||
              "Could not load the previous-task editing setting."
          );
        }
      })
      .finally(() => {
        if (active) setSettingsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchSettings]);

  const handlePreviousTaskEditChange = async (event) => {
    const enabled = event.target.checked;
    setSettingsSaving(true);
    setSettingsError("");

    try {
      const token = localStorage.getItem("token");
      const response = await api.put(
        "/api/settings/previous-task-edits",
        { enabled },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAllowPreviousTaskEdits(response.data.enabled);
    } catch (requestError) {
      console.error("Error updating task editing setting:", requestError);
      setSettingsError(
        requestError.response?.data?.message ||
          "Could not update the previous-task editing setting."
      );
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleDelete = async (user) => {
    const confirmed = window.confirm(
      `Delete ${user.name || user.email}? Their tasks and monthly report entries will also be deleted. This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(user.id);
    setError("");
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      const response = await api.delete(`/api/users/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers((previousUsers) =>
        previousUsers.filter(
          (existingUser) => String(existingUser.id) !== String(user.id)
        )
      );
      setMessage(response.data?.message || "Employee account deleted.");
    } catch (requestError) {
      console.error("Error deleting user:", requestError);
      setError(
        requestError.response?.data?.message ||
          `Could not delete ${user.name || "this employee"}.`
      );
    } finally {
      setDeletingId(null);
    }
  };

  if (!isAdmin) {
    return (
      <main className="p-6 text-[var(--foreground)]">
        Admin access is required to manage users.
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl p-4 text-[var(--foreground)] sm:p-6 lg:p-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-blue-600">
            Administration
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Manage Users
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Add employee accounts and manage access to the portal.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadUsers}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-sm font-semibold transition-colors hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] disabled:opacity-60"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            to="/register"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <UserPlus className="size-4" />
            Add Employee
          </Link>
        </div>
      </header>

      <section className="mb-6 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-3xl">
            <h2 className="font-semibold">
              Previous task editing
            </h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Allow employees to edit their own tasks from earlier dates.
              Current and future tasks remain editable.
            </p>
          </div>
          <label className="inline-flex shrink-0 cursor-pointer items-center gap-3 text-sm font-semibold">
            <span>
              {settingsLoading
                ? "Loading..."
                : allowPreviousTaskEdits
                  ? "Allowed"
                  : "Not allowed"}
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={allowPreviousTaskEdits}
              onChange={handlePreviousTaskEditChange}
              disabled={settingsLoading || settingsSaving || Boolean(settingsError)}
              className="size-5 accent-blue-600 disabled:cursor-not-allowed"
              aria-label="Allow employees to edit previous tasks"
            />
          </label>
        </div>
        {settingsError && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {settingsError}
          </p>
        )}
      </section>

      {message && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
        >
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <section className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-sm">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3 sm:px-5">
          <h2 className="font-semibold">Employee accounts</h2>
          <span className="text-sm text-[var(--muted-foreground)]">
            {users.length} total
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead className="bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] text-xs uppercase tracking-wide text-[var(--muted-foreground)]">
              <tr>
                <th className="px-4 py-3 font-semibold sm:px-5">Name</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3 text-right font-semibold sm:px-5">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-[var(--muted-foreground)]"
                  >
                    Loading employee accounts...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-[var(--muted-foreground)]"
                  >
                    No employee accounts found.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isProtectedAccount =
                    String(user.role || "").toLowerCase() === "admin" ||
                    String(user.id) === String(currentUser.id);

                  return (
                    <tr key={user.id}>
                      <td className="px-4 py-3 font-medium sm:px-5">
                        {user.name || "Unnamed user"}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {user.email || "—"}
                      </td>
                      <td className="px-4 py-3 capitalize">
                        {user.role || "employee"}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {formatCreatedAt(user.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right sm:px-5">
                        {!isProtectedAccount && (
                          <button
                            type="button"
                            onClick={() => handleDelete(user)}
                            disabled={deletingId === user.id}
                            aria-label={`Delete ${user.name || user.email}`}
                            className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-200 px-3 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                          >
                            <Trash2 className="size-4" />
                            {deletingId === user.id ? "Deleting..." : "Delete"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
