
import API from "./api";

// Get all notifications
export const getNotifications = async () => {
  const response = await API.get("/notifications");
  return response.data.notifications;
};

// Create a notification
export const addNotification = async (notificationData) => {
  const response = await API.post("/notifications", notificationData);
  return response.data.notification;
};

// Mark notification as read
export const markNotificationAsRead = async (id) => {
  const response = await API.patch(`/notifications/${id}/read`);
  return response.data.notification;
};

// Delete notification
export const deleteNotification = async (id) => {
  const response = await API.delete(`/notifications/${id}`);
  return response.data;
};
