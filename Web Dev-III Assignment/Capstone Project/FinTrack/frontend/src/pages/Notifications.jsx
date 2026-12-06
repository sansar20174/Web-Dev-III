
import { useEffect, useState } from "react";

import {
  getNotifications,
  markNotificationAsRead,
  deleteNotification
} from "../services/notificationService";

import socket from "../services/socket";
import "../styles/Notifications.css";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let ignore = false;
    const handleNewNotification = (notification) => {
      if (!ignore) {
        setNotifications((previous) => [
          notification,
          ...previous.filter((item) => item._id !== notification._id)
        ]);
      }
    };

    const loadNotifications = async () => {
      try {
        const data = await getNotifications();

        if (!ignore) {
          setNotifications(data || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message ||
            "Unable to load notifications."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    socket.on("newNotification", handleNewNotification);
    loadNotifications();

    return () => {
      ignore = true;
      socket.off("newNotification", handleNewNotification);
    };
  }, []);

  const unreadCount = notifications.filter(
    (item) => !item.isRead
  ).length;

  const visibleNotifications = notifications.filter((item) => {
    if (filter === "unread") return !item.isRead;
    if (filter === "read") return item.isRead;
    return true;
  });

  const handleMarkRead = async (id) => {
    try {
      const updatedNotification =
        await markNotificationAsRead(id);

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === id ? updatedNotification : item
        )
      );
      window.dispatchEvent(new CustomEvent(
        "fintrack:notification-updated",
        { detail: updatedNotification }
      ));
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update notification."
      );
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteNotification(id);

      setNotifications((previous) =>
        previous.filter((item) => item._id !== id)
      );
      window.dispatchEvent(new CustomEvent(
        "fintrack:notification-deleted",
        { detail: id }
      ));
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete notification."
      );
    }
  };

  const getIcon = (type) => {
    if (type === "transaction") return "💳";
    if (type === "budget") return "⚠️";
    return "🔔";
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  if (loading) {
    return <div className="dashboard">Loading notifications...</div>;
  }

  return (
    <div className="dashboard notifications-page">
      <section className="notifications-hero">
        <div>
          <span className="notifications-eyebrow">STAY IN THE LOOP</span>
          <h1>Notifications</h1>
          <p>Important updates about your transactions and financial activity.</p>
        </div>
        <div className="notifications-count-card">
          <strong>{unreadCount}</strong>
          <span>Unread updates</span>
        </div>
      </section>

      {error && (
        <p className="error-message">{error}</p>
      )}

      <section className="notification-section">
        <div className="notification-heading">
          <div>
            <h2>Recent Notifications</h2>
            <p>{unreadCount} unread · {notifications.length} total</p>
          </div>
          <div className="notification-filters" aria-label="Filter notifications">
            <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All <span>{notifications.length}</span></button>
            <button className={filter === "unread" ? "active" : ""} onClick={() => setFilter("unread")}>Unread <span>{unreadCount}</span></button>
            <button className={filter === "read" ? "active" : ""} onClick={() => setFilter("read")}>Read</button>
          </div>
        </div>

        {notifications.length === 0 ? (
          <div className="notification-empty">
            <span>🔔</span>
            <h3>No notifications yet</h3>
            <p>Your financial updates will appear here.</p>
          </div>
        ) : visibleNotifications.length === 0 ? (
          <div className="notification-empty notification-filter-empty">
            <span>✓</span>
            <h3>Nothing to show here</h3>
            <p>There are no {filter} notifications right now.</p>
            <button onClick={() => setFilter("all")}>View all notifications</button>
          </div>
        ) : (
          <div className="notification-list">
            {visibleNotifications.map((item) => (
              <div
                className={`notification-card ${
                  item.isRead ? "read" : "unread"
                }`}
                key={item._id}
              >
                <div className="notification-icon">
                  {getIcon(item.type)}
                </div>

                <div className="notification-content">
                  <h3>{item.title}</h3>
                  <p>{item.message}</p>

                  <span className="notification-date">
                    {formatDate(item.createdAt)}
                  </span>
                </div>

                <div className="notification-actions">
                  {!item.isRead && (
                    <button
                      onClick={() => handleMarkRead(item._id)}
                    >
                      Mark Read
                    </button>
                  )}

                  <button
                    className="delete-notification"
                    onClick={() => handleDelete(item._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Notifications;
