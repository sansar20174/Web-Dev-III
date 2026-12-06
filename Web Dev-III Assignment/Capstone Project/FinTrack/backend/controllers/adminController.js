const User = require("../models/User");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");

// Return high-level system statistics without exposing users' financial records.
const getAdminOverview = async (req, res) => {
  try {
    const [totalUsers, totalTransactions, totalBudgets, adminUsers] =
      await Promise.all([
        User.countDocuments(),
        Transaction.countDocuments(),
        Budget.countDocuments(),
        User.countDocuments({ role: "admin" })
      ]);

    res.status(200).json({
      success: true,
      overview: {
        totalUsers,
        regularUsers: totalUsers - adminUsers,
        adminUsers,
        totalTransactions,
        totalBudgets
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not load admin overview."
    });
  }
};

// List account details only. Password hashes and financial data are never returned.
const getUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("name email role createdAt")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not load users."
    });
  }
};

module.exports = { getAdminOverview, getUsers };
