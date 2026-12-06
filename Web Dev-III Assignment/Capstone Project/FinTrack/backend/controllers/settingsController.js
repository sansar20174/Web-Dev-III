const User = require("../models/User");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const Notification = require("../models/Notification");
const bcrypt = require("bcryptjs");

const getSettings = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password -githubId");
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    res.json({ success: true, user: { ...user.toObject(), hasPassword: Boolean((await User.findById(req.user.id).select("password")).password) } });
  } catch (error) {
    res.status(500).json({ success: false, message: "Could not load settings." });
  }
};

const updateProfile = async (req, res) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const avatarUrl = typeof req.body.avatarUrl === "string" ? req.body.avatarUrl.trim() : "";
    if (!name || name.length > 60) {
      return res.status(400).json({ success: false, message: "Name must contain 1 to 60 characters." });
    }
    if (avatarUrl && (!/^https:\/\//i.test(avatarUrl) || avatarUrl.length > 500)) {
      return res.status(400).json({ success: false, message: "Profile image must be a valid HTTPS URL." });
    }
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { name, avatarUrl } },
      { new: true, runValidators: true }
    ).select("-password -githubId");
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    res.json({ success: true, message: "Profile updated successfully.", user });
  } catch (error) {
    res.status(500).json({ success: false, message: "Could not update profile." });
  }
};

const updatePreferences = async (req, res) => {
  try {
    const allowed = ["notifications", "finance", "appearance"];
    const updates = {};
    for (const group of allowed) {
      if (req.body[group] && typeof req.body[group] === "object" && !Array.isArray(req.body[group])) {
        for (const [key, value] of Object.entries(req.body[group])) {
          updates[`preferences.${group}.${key}`] = value;
        }
      }
    }
    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: "No valid preferences were provided." });
    }
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password -githubId");
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    res.json({ success: true, message: "Preferences saved.", preferences: user.preferences });
  } catch (error) {
    res.status(400).json({ success: false, message: "Invalid preference value. Please check your selections." });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: "Enter your current password and a new password of at least 8 characters." });
    }
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    if (!user.password) {
      return res.status(400).json({ success: false, message: "This account uses GitHub sign-in and does not have a FinTrack password." });
    }
    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) return res.status(401).json({ success: false, message: "Current password is incorrect." });
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ success: true, message: "Password changed successfully. Please sign in again on other devices if needed." });
  } catch (error) {
    res.status(500).json({ success: false, message: "Could not change password." });
  }
};

const exportData = async (req, res) => {
  try {
    const [user, transactions, budgets, notifications] = await Promise.all([
      User.findById(req.user.id).select("name email role createdAt preferences"),
      Transaction.find({ userId: req.user.id }).lean(),
      Budget.find({ userId: req.user.id }).lean(),
      Notification.find({ userId: req.user.id }).lean()
    ]);
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    res.json({
      success: true,
      exportedAt: new Date().toISOString(),
      account: user,
      transactions,
      budgets,
      notifications
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Could not export account data." });
  }
};

const deleteAccount = async (req, res) => {
  try {
    const { confirmation, password } = req.body;
    if (confirmation !== "DELETE MY ACCOUNT") {
      return res.status(400).json({ success: false, message: "Type DELETE MY ACCOUNT exactly to confirm." });
    }
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    if (user.password) {
      if (!password || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ success: false, message: "Your current password is required to delete this account." });
      }
    }
    await Promise.all([
      Transaction.deleteMany({ userId: req.user.id }),
      Budget.deleteMany({ userId: req.user.id }),
      Notification.deleteMany({ userId: req.user.id }),
      User.deleteOne({ _id: req.user.id })
    ]);
    res.json({ success: true, message: "Account and associated FinTrack data deleted." });
  } catch (error) {
    res.status(500).json({ success: false, message: "Could not delete account." });
  }
};

module.exports = { getSettings, updateProfile, updatePreferences, changePassword, exportData, deleteAccount };