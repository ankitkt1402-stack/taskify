import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  CalendarRange,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Moon,
  Plus,
  Sun,
  UsersRound,
  UserRound,
  X,
} from "lucide-react";
import {
  Sidebar,
  SidebarFooter,
  SidebarHeader,
  SidebarItem,
  SidebarNav,
  SidebarSection,
  SidebarToggle,
  useSidebar,
} from "@/components/ui/sidebar";
import { useTheme } from "@/lib/theme";
import api from "@/services/api";
import { UserAvatar } from "@/components/ui/UserAvatar";


function readUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
}

function KairaMark({ isDark }) {
  const { collapsed } = useSidebar();

  return (
    <div
      className={
        collapsed
          ? "flex size-10 items-center justify-center overflow-hidden rounded-lg bg-transparent"
          : "flex min-w-0 items-center rounded-lg bg-transparent px-2.5 py-1"
      }
    >
      <img
        src={isDark ? "/kaira-logo-dark.png" : "/kaira-logo.png"}
        alt="Kaira Technologies"
        className={
          collapsed
            ? "size-10 object-cover object-[30%_center]"
            : "h-12 w-auto max-w-[196px] object-contain object-left"
        }
      />
    </div>
  );
}

function UserFooter({ onNavigate }) {
  const { collapsed } = useSidebar();
  const navigate = useNavigate();
  const user = readUser();

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const openProfile = () => {
    if (user?.id) {
      navigate(`/employees/${user.id}`);
      onNavigate?.();
    }
  };

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-2">
        {user?.id ? (
          <button
            type="button"
            onClick={openProfile}
            aria-label="My Profile"
            title={`${user.name || "User"} — My Profile`}
            className="flex size-8 items-center justify-center overflow-hidden rounded-full bg-blue-600 text-[11px] font-semibold text-white transition-transform hover:scale-105 hover:bg-blue-700"
          >
            <UserAvatar name={user.name || "User"} avatarUrl={user.avatar_url} size={32} />
          </button>
        ) : null}
        <button
          type="button"
          onClick={logout}
          aria-label="Log out"
          title="Log out"
          className="flex size-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/60 dark:hover:text-blue-400"
        >
          <LogOut className="size-4" strokeWidth={1.75} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 items-center gap-2.5">
      <button
        type="button"
        onClick={openProfile}
        disabled={!user?.id}
        title={user?.id ? "View my profile" : undefined}
        className="-ml-1 flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] disabled:pointer-events-none"
      >
        <UserAvatar
          name={user.name || "User"}
          avatarUrl={user.avatar_url}
          size={36}
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] font-semibold leading-tight text-[var(--foreground)]">
            {user.name || "User"}
          </div>
          <div className="truncate text-[12px] leading-tight text-[var(--muted-foreground)]">
            {user.email || user.role || "Signed in"}
          </div>
        </div>
      </button>
      <button
        type="button"
        onClick={logout}
        aria-label="Log out"
        title="Log out"
        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/60 dark:hover:text-blue-400"
      >
        <LogOut className="size-[18px]" strokeWidth={1.75} />
      </button>
    </div>
  );
}

const WORKSPACE_ITEMS = [
  {
    id: "dashboard",
    label: "Dashboard",
    to: "/dashboard",
    icon: LayoutDashboard,
    active: (path) => path === "/dashboard",
  },
  {
    id: "tasks",
    label: "Tasks",
    to: "/tasks",
    icon: ListTodo,
    active: (path) => path.startsWith("/tasks") || path.startsWith("/edit-task"),
  },
  {
    id: "add-task",
    label: "Add Task",
    to: "/add-task",
    icon: Plus,
    active: (path) => path === "/add-task",
  },
];

const REPORT_ITEMS = [
  {
    id: "weekly",
    label: "Weekly Report",
    to: "/weekly-report",
    icon: CalendarRange,
    active: (path) => path === "/weekly-report",
  },
  {
    id: "monthly",
    label: "Monthly Report",
    to: "/monthly-report",
    icon: CalendarDays,
    active: (path) => path === "/monthly-report",
  },
];

function getPageTitle(pathname) {
  if (pathname === "/dashboard") return "Dashboard";
  if (pathname === "/tasks") return "My Tasks";
  if (pathname.startsWith("/tasks/")) return "Task Details";
  if (pathname.startsWith("/edit-task/")) return "Edit Task";
  if (pathname === "/add-task") return "Add Weekly Tasks";
  if (pathname === "/weekly-report") return "Weekly Report";
  if (pathname === "/monthly-report") return "Monthly Report";
  if (pathname === "/manage-users") return "Manage Users";
  if (pathname.startsWith("/employees/")) return "Employee Profile";
  return "Employee Task Portal";
}

/* -- SidebarAvatars: fetches all users and shows their SVG avatars -- */
function SidebarAvatars() {
  const { collapsed } = useSidebar();
  const [users, setUsers] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    api.get("/api/users", { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setUsers(Array.isArray(res.data.users) ? res.data.users : []))
      .catch(() => {});
  }, []);

  if (users.length === 0) return null;

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-3 border-t border-[var(--border)] px-2 py-4">
        {users.map((u, idx) => (
          <button
            key={u.id}
            type="button"
            title={u.name || "User"}
            aria-label={`View profile of ${u.name || "User"}`}
            onClick={() => navigate(`/employees/${u.id}`)}
            className="shrink-0 overflow-hidden rounded-full transition-transform hover:scale-110"
          >
            <UserAvatar name={u.name || "User"} size={36} index={idx} />
          </button>
        ))}
      </div>
    );
  }

  return (
    <section className="mx-2 my-3 rounded-xl border border-[var(--border)] bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] px-3 py-3.5">
      <p className="mb-3 px-1 text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
        Team
      </p>
      <div className="flex flex-col gap-1.5">
        {users.map((u, idx) => (
          <button
            key={u.id}
            type="button"
            onClick={() => navigate(`/employees/${u.id}`)}
            className="flex items-center gap-3 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)]"
          >
            <span className="shrink-0 overflow-hidden rounded-full">
              <UserAvatar name={u.name || "User"} size={36} index={idx} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold leading-tight text-[var(--foreground)]">
                {u.name || "User"}
              </span>
              <span className="block truncate text-[12px] leading-tight text-[var(--muted-foreground)]">
                {u.designation || u.role || ""}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function SidebarContent({
  onNavigate,
  isMobile = false,
  onCloseMobile,
  isDark = false,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const user = readUser();

  const handleNav = (to) => {
    navigate(to);
    onNavigate?.();
  };

  return (
    <>
      <SidebarHeader className="h-auto min-h-[72px] border-b border-[var(--border)] py-3">
        <KairaMark isDark={isDark} />
        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="ml-auto flex size-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] hover:text-[var(--foreground)]"
          >
            <X className="size-4" />
          </button>
        ) : (
          <SidebarToggle className="ml-auto" />
        )}
      </SidebarHeader>

      <SidebarNav>
        <SidebarSection label="Workspace">
          {WORKSPACE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <SidebarItem
                key={item.id}
                icon={<Icon className="size-[20px]" strokeWidth={1.85} />}
                active={item.active(location.pathname)}
                onClick={() => handleNav(item.to)}
              >
                {item.label}
              </SidebarItem>
            );
          })}
        </SidebarSection>

        <SidebarSection label="Reports">
          {REPORT_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <SidebarItem
                key={item.id}
                icon={<Icon className="size-[20px]" strokeWidth={1.85} />}
                active={item.active(location.pathname)}
                onClick={() => handleNav(item.to)}
              >
                {item.label}
              </SidebarItem>
            );
          })}
        </SidebarSection>

        <SidebarSection label="Account">
          {user?.id ? (
            <SidebarItem
              icon={<UserRound className="size-[20px]" strokeWidth={1.85} />}
              active={location.pathname === `/employees/${user.id}`}
              onClick={() => handleNav(`/employees/${user.id}`)}
            >
              My Profile
            </SidebarItem>
          ) : null}
        </SidebarSection>

        {String(user?.role || "").toLowerCase() === "admin" ? (
          <SidebarSection label="Administration">
            <SidebarItem
              icon={<UsersRound className="size-[20px]" strokeWidth={1.85} />}
              active={location.pathname === "/manage-users"}
              onClick={() => handleNav("/manage-users")}
            >
              Manage Users
            </SidebarItem>
          </SidebarSection>
        ) : null}

        <SidebarAvatars />
      </SidebarNav>

      <SidebarFooter>
        <UserFooter onNavigate={onNavigate} />
      </SidebarFooter>
    </>
  );
}

export default function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1024px)").matches
  );
  const [mobileDrawer, setMobileDrawer] = useState({ open: false, path: "" });
  const mobileOpen =
    mobileDrawer.open && mobileDrawer.path === location.pathname;

  const openMobileDrawer = () => {
    setMobileDrawer({ open: true, path: location.pathname });
  };

  const closeMobileDrawer = () => {
    setMobileDrawer({ open: false, path: "" });
  };

  // Keep desktop collapsed state responsive to tablet breakpoints
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1024px)");
    const handleChange = (e) => {
      setCollapsed(e.matches);
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  return (
    <div className="relative z-10 flex h-dvh min-h-0 w-full overflow-hidden">
      {/* Desktop / Tablet Sidebar */}
      <div className="hidden h-full md:flex">
        <Sidebar
          variant="collapsible"
          width={264}
          collapsedWidth={68}
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          aria-label="Main navigation"
          className="bg-white/95 backdrop-blur-md shadow-[1px_0_0_rgba(9,9,11,0.05)] dark:bg-[#090d16]/95 dark:shadow-[1px_0_0_rgba(255,255,255,0.06)]"
        >
          <SidebarContent isDark={isDark} />
        </Sidebar>
      </div>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={closeMobileDrawer}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">
            <Sidebar
              variant="default"
              width={272}
              aria-label="Mobile navigation"
              className="bg-white shadow-2xl dark:bg-[#090d16]"
            >
              <SidebarContent
                isMobile
                isDark={isDark}
                onNavigate={closeMobileDrawer}
                onCloseMobile={closeMobileDrawer}
              />
            </Sidebar>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[var(--border)] bg-white/90 px-4 backdrop-blur-md dark:bg-[#090d16]/90 md:hidden">
          <button
            type="button"
            onClick={openMobileDrawer}
            aria-label="Open navigation menu"
            className="flex size-9 items-center justify-center rounded-lg border border-[var(--border)] bg-white text-[var(--foreground)] transition-colors hover:bg-blue-50 dark:bg-[#0f1623] dark:hover:bg-blue-950/50"
          >
            <Menu className="size-5" />
          </button>
          <div className="rounded-md">
            <img
              src={isDark ? "/kaira-logo-dark.png" : "/kaira-logo.png"}
              alt="Kaira Technologies"
              className="h-8 w-auto object-contain"
            />
          </div>
          <span className="ml-auto truncate text-xs font-semibold text-[var(--muted-foreground)]">
            {getPageTitle(location.pathname)}
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to Light Mode" : "Switch to Night Mode"}
            className="flex size-9 items-center justify-center rounded-lg border border-[var(--border)] bg-white text-[var(--foreground)] transition-colors hover:bg-blue-50 dark:bg-[#0f1623] dark:hover:bg-blue-950/50"
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </header>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          {location.pathname !== "/dashboard" && (
            <div className="sticky top-0 z-20 border-b border-[var(--border)] bg-white/90 px-5 py-2.5 backdrop-blur-md dark:bg-[#090d16]/90 md:px-8">
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-[var(--muted-foreground)] transition-colors hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/50 dark:hover:text-blue-300"
              >
                <LayoutDashboard className="size-4" strokeWidth={1.8} />
                Back to Dashboard
              </button>
            </div>
          )}
          <Outlet />
        </div>
      </div>
    </div>
  );
}
