
const express = require("express");
const router = express.Router();

const {
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget
} = require("../controllers/budgetController");

const { protect } = require("../middleware/authMiddleware");

// All budget routes require login
router.use(protect);

// GET all budgets
router.get("/", getBudgets);

// CREATE budget
router.post("/", createBudget);

// UPDATE budget
router.put("/:id", updateBudget);

// DELETE budget
router.delete("/:id", deleteBudget);

module.exports = router;
