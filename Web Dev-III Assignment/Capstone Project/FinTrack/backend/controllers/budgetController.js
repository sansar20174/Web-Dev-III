
const Budget = require("../models/Budget");

// Get budgets for a selected month and year
const getBudgets = async (req, res) => {
  try {
    const today = new Date();

    const month = req.query.month
      ? Number(req.query.month)
      : today.getMonth() + 1;

    const year = req.query.year
      ? Number(req.query.year)
      : today.getFullYear();

    if (
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      !Number.isInteger(year) ||
      year < 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid month and year."
      });
    }

    const budgets = await Budget.find({
      userId: req.user.id,
      month,
      year
    }).sort({ category: 1 });

    res.status(200).json({
      success: true,
      count: budgets.length,
      budgets
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not fetch budgets.",
      error: error.message
    });
  }
};

// Create a new budget
const createBudget = async (req, res) => {
  try {
    const { category, monthlyLimit } = req.body;

    const today = new Date();

    const month = req.body.month ?? today.getMonth() + 1;
    const year = req.body.year ?? today.getFullYear();

    if (!category || monthlyLimit === undefined) {
      return res.status(400).json({
        success: false,
        message: "Category and monthly limit are required."
      });
    }

    const limit = Number(monthlyLimit);

    if (!Number.isFinite(limit) || limit < 0) {
      return res.status(400).json({
        success: false,
        message: "Monthly limit must be a valid non-negative number."
      });
    }

    if (
      !Number.isInteger(Number(month)) ||
      Number(month) < 1 ||
      Number(month) > 12 ||
      !Number.isInteger(Number(year)) ||
      Number(year) < 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid month and year."
      });
    }

    const budget = await Budget.create({
      userId: req.user.id,
      category: category.trim(),
      monthlyLimit: limit,
      month: Number(month),
      year: Number(year)
    });

    res.status(201).json({
      success: true,
      message: "Budget created successfully.",
      budget
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A budget for this category and month already exists."
      });
    }

    res.status(500).json({
      success: false,
      message: "Could not create budget.",
      error: error.message
    });
  }
};

// Update an existing budget
const updateBudget = async (req, res) => {
  try {
    const updates = {};

    if (req.body.category !== undefined) {
      if (!req.body.category.trim()) {
        return res.status(400).json({
          success: false,
          message: "Category cannot be empty."
        });
      }

      updates.category = req.body.category.trim();
    }

    if (req.body.monthlyLimit !== undefined) {
      const limit = Number(req.body.monthlyLimit);

      if (!Number.isFinite(limit) || limit < 0) {
        return res.status(400).json({
          success: false,
          message: "Monthly limit must be a valid non-negative number."
        });
      }

      updates.monthlyLimit = limit;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a category or monthly limit to update."
      });
    }

    const budget = await Budget.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.id
      },
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found."
      });
    }

    res.status(200).json({
      success: true,
      message: "Budget updated successfully.",
      budget
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A budget for this category and month already exists."
      });
    }

    res.status(500).json({
      success: false,
      message: "Could not update budget.",
      error: error.message
    });
  }
};

// Delete a budget
const deleteBudget = async (req, res) => {
  try {
    const budget = await Budget.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found."
      });
    }

    res.status(200).json({
      success: true,
      message: "Budget deleted successfully."
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not delete budget.",
      error: error.message
    });
  }
};

module.exports = {
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget
};
