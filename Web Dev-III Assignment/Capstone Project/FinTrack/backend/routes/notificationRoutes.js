
const express = require("express");
const router = express.Router();

const {
  createNotification,
  getNotifications,
  markAsRead,
  deleteNotification
} = require("../controllers/notificationController");

const { protect } = require("../middleware/authMiddleware");

// Protect all notification routes
router.use(protect);

// Create notification
router.post("/", createNotification);

// Get all notifications
router.get("/", getNotifications);

// Mark notification as read
router.patch("/:id/read", markAsRead);

// Delete notification
router.delete("/:id", deleteNotification);

module.exports = router;
