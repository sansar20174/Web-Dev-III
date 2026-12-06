const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  getSettings,
  updateProfile,
  updatePreferences,
  changePassword,
  exportData,
  deleteAccount
} = require("../controllers/settingsController");

router.use(protect);
router.get("/", getSettings);
router.patch("/profile", updateProfile);
router.patch("/preferences", updatePreferences);
router.patch("/password", changePassword);
router.get("/export", exportData);
router.delete("/account", deleteAccount);

module.exports = router;
