import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Bell,
  ChartNoAxesCombined,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings as SettingsIcon,
  Users,
  Sun,
  Wallet,
  X
} from "lucide-react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { getNotifications } from "../services/notificationService";
import socket from "../services/socket";
import "../styles/App.css";

const userNavigation = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard },
  { label: "Transactions", path: "/transactions", icon: ArrowLeftRight },
  { label: "Budgets", path: "/budgets", icon: Wallet },
  { label: "Analytics", path: "/analytics", icon: ChartNoAxesCombined },
  { label: "Notifications", path: "/notifications", icon: Bell },
  { label: "Settings", path: "/settings", icon: SettingsIcon }
];

const adminNavigation = [
  { label: "Admin Dashboard", path: "/", icon: LayoutDashboard },
  { label: "User Management", path: "/admin/users", icon: Users },
  { label: "Notifications", path: "/notifications", icon: Bell }
];

const pageDescriptions = {
  "/": "Your platform overview and account activity, all in one place.",
  "/admin/users": "View registered accounts and their access roles.",
  "/transactions": "Review and manage your financial activity.",
  "/budgets": "Plan your spending and stay on track.",
  "/analytics": "Understand your income, expenses and savings.",
  "/notifications": "Stay up to date with your financial activity.",
  "/settings": "Manage your appearance, account and session."
};

function getInitialTheme() {
  const savedTheme = localStorage.getItem("fintrack-theme");

  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(getInitialTheme);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationError, setNotificationError] = useState("");
  const [toast, setToast] = useState(null);
  const shellActionsRef = useRef(null);

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = user.role === "admin";
  const navigation = isAdmin ? adminNavigation : userNavigation;
  const currentPage = navigation.find(
    (item) => item.path === location.pathname
  ) || navigation[0];
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("fintrack-theme", theme);
  }, [theme]);

  useEffect(() => {
    const syncTheme = (event) => {
      if (event.detail?.theme === "light" || event.detail?.theme === "dark") {
        setTheme(event.detail.theme);
      }
    };

    window.addEventListener("fintrack:theme-updated", syncTheme);
    return () => window.removeEventListener("fintrack:theme-updated", syncTheme);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) return undefined;

    let active = true;
    const handleNewNotification = (notification) => {
      if (!active) return;

      setNotifications((previous) => [
        notification,
        ...previous.filter((item) => item._id !== notification._id)
      ]);
      setToast(notification);
    };
    const handleNotificationUpdated = (event) => {
      setNotifications((previous) => previous.map((item) => (
        item._id === event.detail._id ? event.detail : item
      )));
    };
    const handleNotificationDeleted = (event) => {
      setNotifications((previous) => previous.filter(
        (item) => item._id !== event.detail
      ));
    };

    getNotifications()
      .then((data) => {
        if (active) {
          setNotifications((current) => {
            const currentIds = new Set(current.map((item) => item._id));
            return [
              ...current,
              ...(data || []).filter((item) => !currentIds.has(item._id))
            ];
          });
        }
      })
      .catch((error) => {
        console.error("Unable to load notifications:", error);
        if (active) setNotificationError("Could not load notifications.");
      });

    socket.auth = { token };
    socket.on("newNotification", handleNewNotification);
    window.addEventListener(
      "fintrack:notification-updated",
      handleNotificationUpdated
    );
    window.addEventListener(
      "fintrack:notification-deleted",
      handleNotificationDeleted
    );
    socket.connect();

    return () => {
      active = false;
      socket.off("newNotification", handleNewNotification);
      window.removeEventListener(
        "fintrack:notification-updated",
        handleNotificationUpdated
      );
      window.removeEventListener(
        "fintrack:notification-deleted",
        handleNotificationDeleted
      );
      socket.disconnect();
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!toast) return undefined;

    const timeout = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!notificationOpen && !menuOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (
        notificationOpen &&
        !shellActionsRef.current?.contains(event.target)
      ) {
        setNotificationOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setNotificationOpen(false);
        setMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen, notificationOpen]);

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    socket.disconnect();
    navigate("/login");
  }

  function openNotifications() {
    setNotificationOpen(false);
    setToast(null);
    navigate("/notifications");
  }

  return (
    <div className="app-container">
      {menuOpen && (
        <button
          className="mobile-overlay"
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Wallet size={23} />
          </div>
          <h2>
            Fin<span>Track</span>
          </h2>
          <button
            className="close-menu"
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <p className="menu-label">WORKSPACE</p>
        <nav aria-label="Main navigation">
          {navigation.map(({ label, path, icon: Icon }) => {
            const isActive = location.pathname === path;
            return (
              <Link
                key={path}
                className={`nav-item ${isActive ? "active" : ""}`}
                to={path}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={19} />
                <span>{label}</span>
                {label === "Notifications" && unreadCount > 0 && (
                  <span className="sidebar-notification-count">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            className="nav-item theme-toggle"
            type="button"
            onClick={() => setTheme((current) => (
              current === "dark" ? "light" : "dark"
            ))}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            <span>{theme === "dark" ? "Light appearance" : "Dark appearance"}</span>
          </button>

          <div className="user-profile">
            <div className="avatar">
              {(user.name || "U").charAt(0).toUpperCase()}
            </div>
            <div className="user-profile-details">
              <h4>{user.name || "User"}</h4>
              <p>{isAdmin ? "Administrator" : "Personal account"}</p>
            </div>
          </div>

          <button
            className="nav-item logout"
            type="button"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="shell-topbar">
          <div className="shell-heading">
            <button
              className="mobile-menu"
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={21} />
            </button>
            <div>
              <p className="shell-eyebrow">FINTRACK WORKSPACE</p>
              <h1>{currentPage.label}</h1>
              <p>{pageDescriptions[currentPage.path]}</p>
            </div>
          </div>

          <div className="shell-actions" ref={shellActionsRef}>
            <button
              className="notification-btn"
              type="button"
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
              aria-expanded={notificationOpen}
              onClick={() => setNotificationOpen((open) => !open)}
            >
              <Bell size={19} />
              {unreadCount > 0 && (
                <span className="notification-count">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
            <div className="top-avatar" aria-label={user.name || "User"}>
              {(user.name || "U").charAt(0).toUpperCase()}
            </div>

            {notificationOpen && (
              <section className="notification-popover" aria-label="Notifications">
                <div className="notification-popover-heading">
                  <div>
                    <h2>Notifications</h2>
                    <p>{unreadCount} unread</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close notifications"
                    onClick={() => setNotificationOpen(false)}
                  >
                    <X size={18} />
                  </button>
                </div>

                {notificationError && (
                  <p className="notification-popover-error" role="alert">
                    {notificationError}
                  </p>
                )}
                {notifications.length === 0 && !notificationError ? (
                  <p className="notification-popover-empty">
                    You&apos;re all caught up.
                  </p>
                ) : notifications.length > 0 ? (
                  <div className="notification-popover-list">
                    {notifications.slice(0, 5).map((notification) => (
                      <button
                        className={`notification-popover-item ${
                          notification.isRead ? "" : "unread"
                        }`}
                        type="button"
                        key={notification._id}
                        onClick={openNotifications}
                      >
                        <span className="notification-popover-dot" />
                        <span>
                          <strong>{notification.title}</strong>
                          <small>{notification.message}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : null}
                <button
                  className="notification-popover-link"
                  type="button"
                  onClick={openNotifications}
                >
                  View all notifications
                </button>
              </section>
            )}
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>
      </main>

      {toast && (
        <button
          className="notification-toast"
          type="button"
          onClick={openNotifications}
          aria-live="polite"
        >
          <span className="notification-toast-icon">
            <Bell size={18} />
          </span>
          <span>
            <strong>{toast.title || "New notification"}</strong>
            <small>{toast.message}</small>
          </span>
        </button>
      )}
    </div>
  );
}

export default AppShell;




