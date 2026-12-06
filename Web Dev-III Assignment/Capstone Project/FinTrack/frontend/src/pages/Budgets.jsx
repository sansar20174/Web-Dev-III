
import { useEffect, useState } from "react";
import {
  getBudgets,
  addBudget,
  updateBudget,
  deleteBudget
} from "../services/budgetService";
import { getTransactions } from "../services/transactionService";
import "../styles/Budgets.css";

function Budgets() {
  const today = new Date();

  const [budgets, setBudgets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    category: "",
    monthlyLimit: ""
  });

  useEffect(() => {
    let ignore = false;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [budgetData, transactionData] = await Promise.all([
          getBudgets(month, year),
          getTransactions()
        ]);

        if (!ignore) {
          setBudgets(budgetData || []);
          setTransactions(transactionData || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to load budget data."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadData();

    return () => {
      ignore = true;
    };
  }, [month, year]);

  const monthlyExpenses = transactions.filter((transaction) => {
    const transactionDate = new Date(transaction.date);

    return (
      transaction.type === "expense" &&
      transactionDate.getMonth() + 1 === month &&
      transactionDate.getFullYear() === year
    );
  });

  const getSpent = (category) => {
    return monthlyExpenses
      .filter((transaction) => transaction.category === category)
      .reduce((total, transaction) => total + Number(transaction.amount), 0);
  };

  const totalBudget = budgets.reduce(
    (total, budget) => total + Number(budget.monthlyLimit),
    0
  );

  const totalSpent = monthlyExpenses.reduce(
    (total, transaction) => total + Number(transaction.amount),
    0
  );

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData({ category: "", monthlyLimit: "" });
    setShowModal(true);
  };

  const openEditModal = (budget) => {
    setEditingId(budget._id);
    setFormData({
      category: budget.category,
      monthlyLimit: budget.monthlyLimit
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const budgetData = {
        category: formData.category.trim(),
        monthlyLimit: Number(formData.monthlyLimit),
        month,
        year
      };

      if (!budgetData.category || budgetData.monthlyLimit <= 0) {
        setError("Enter a category and a valid monthly limit.");
        return;
      }

      if (editingId) {
        const updatedBudget = await updateBudget(editingId, budgetData);

        setBudgets((previous) =>
          previous.map((budget) =>
            budget._id === editingId ? updatedBudget : budget
          )
        );
      } else {
        const newBudget = await addBudget(budgetData);
        setBudgets((previous) => [...previous, newBudget]);
      }

      setShowModal(false);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save budget."
      );
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this budget?"
    );

    if (!confirmed) return;

    try {
      await deleteBudget(id);

      setBudgets((previous) =>
        previous.filter((budget) => budget._id !== id)
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete budget."
      );
    }
  };

  const monthNames = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
  ];

  if (loading) {
    return <div className="dashboard">Loading budgets...</div>;
  }

  return (
    <div className="dashboard budgets-page">
      <div className="page-toolbar">
        <button className="add-btn" onClick={openAddModal}>
          + Add Budget
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}

      <section className="summary-grid">
        <div className="summary-card">
          <h3>Total Budget</h3>
          <h2>{formatCurrency(totalBudget)}</h2>
        </div>

        <div className="summary-card">
          <h3>Total Spent</h3>
          <h2>{formatCurrency(totalSpent)}</h2>
        </div>

        <div className="summary-card">
          <h3>Remaining Budget</h3>
          <h2>{formatCurrency(totalBudget - totalSpent)}</h2>
        </div>
      </section>

      <section className="budget-section">
        <div className="budget-heading">
          <div>
            <h2>Category Budgets</h2>
            <p>Track your spending category by category.</p>
          </div>

          <div className="month-selectors">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {monthNames.map((name, index) => (
                <option key={name} value={index + 1}>
                  {name}
                </option>
              ))}
            </select>

            <input
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              min="2000"
              max="2100"
            />
          </div>
        </div>

        {budgets.length === 0 ? (
          <div className="empty-state">
            <h3>No budgets found</h3>
            <p>Create your first category budget to get started.</p>
            <button className="add-btn" onClick={openAddModal}>
              Create Budget
            </button>
          </div>
        ) : (
          <div className="budget-list">
            {budgets.map((budget) => {
              const spent = getSpent(budget.category);
              const limit = Number(budget.monthlyLimit);
              const percentage =
                limit > 0 ? (spent / limit) * 100 : 0;

              return (
                <div className="budget-card" key={budget._id}>
                  <div className="budget-card-top">
                    <div>
                      <h3>{budget.category}</h3>
                      <p>
                        {formatCurrency(spent)} spent of{" "}
                        {formatCurrency(limit)}
                      </p>
                    </div>

                    <div className="budget-actions">
                      <button onClick={() => openEditModal(budget)}>
                        Edit
                      </button>

                      <button onClick={() => handleDelete(budget._id)}>
                        Delete
                      </button>
                    </div>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(percentage, 100)}%`,
                        background:
                          percentage > 100 ? "#ef4444" : "#22c55e"
                      }}
                    />
                  </div>

                  <p className="budget-percentage">
                    {percentage.toFixed(1)}% used
                    {percentage > 100 && " | Budget exceeded!"}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>{editingId ? "Edit Budget" : "Add New Budget"}</h2>

            <form onSubmit={handleSubmit}>
              <label>Category</label>
              <input
                type="text"
                placeholder="e.g. Food, Shopping, Travel"
                value={formData.category}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    category: e.target.value
                  })
                }
                required
              />

              <label>Monthly Limit (₹)</label>
              <input
                type="number"
                placeholder="Enter budget amount"
                min="0.01"
                step="0.01"
                value={formData.monthlyLimit}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    monthlyLimit: e.target.value
                  })
                }
                required
              />

              <div className="modal-actions">
                <button type="submit" className="add-btn">
                  {editingId ? "Update Budget" : "Save Budget"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Budgets;
