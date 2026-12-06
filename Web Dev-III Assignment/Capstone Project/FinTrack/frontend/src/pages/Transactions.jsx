
import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Trash2,
  Pencil,
  ArrowUpRight,
  ArrowDownRight,
  X
} from "lucide-react";
import "./Transactions.css";

import {
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction
} from "../services/transactionService";


function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    type: "expense",
    category: "Food",
    date: new Date().toISOString().slice(0, 10),
    description: ""
  });

  // Load transactions from MongoDB
  useEffect(() => {
    let ignore = false;

    const loadTransactions = async () => {
      try {
        const data = await getTransactions();

        if (!ignore) {
          setTransactions(data || []);
        }
      } catch (error) {
        if (!ignore) {
          setError(
            error.response?.data?.message ||
            "Unable to load transactions."
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadTransactions();

    return () => {
      ignore = true;
    };
  }, []);

  // Search and filter
  const filteredTransactions = transactions.filter((transaction) => {
    const matchesSearch =
      transaction.title.toLowerCase().includes(search.toLowerCase()) ||
      transaction.category.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" || transaction.type === filter;

    return matchesSearch && matchesFilter;
  });

  // Calculate totals
  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  // Open form for new transaction
  function openAddForm() {
    setEditingId(null);

    setFormData({
      title: "",
      amount: "",
      type: "expense",
      category: "Food",
      date: new Date().toISOString().slice(0, 10),
      description: ""
    });

    setShowForm(true);
  }

  // Open form for editing
  function openEditForm(transaction) {
    setEditingId(transaction._id);

    setFormData({
      title: transaction.title,
      amount: transaction.amount,
      type: transaction.type,
      category: transaction.category,
      date: new Date(transaction.date).toISOString().slice(0, 10),
      description: transaction.description || ""
    });

    setShowForm(true);
  }

  // Save or update transaction
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const transactionData = {
      ...formData,
      amount: Number(formData.amount)
    };

    try {
      if (editingId) {
        const updated = await updateTransaction(
          editingId,
          transactionData
        );

        setTransactions((previous) =>
          previous.map((t) =>
            t._id === editingId ? updated : t
          )
        );
      } else {
        const created = await addTransaction(transactionData);

        setTransactions((previous) => [
          created,
          ...previous
        ]);
      }

      setShowForm(false);
      setEditingId(null);
    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to save transaction."
      );
    }
  }

  // Delete transaction
  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    try {
      await deleteTransaction(id);

      setTransactions((previous) =>
        previous.filter((t) => t._id !== id)
      );
    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to delete transaction."
      );
    }
  }

  // Format date
  function formatDate(date) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  return (
    <div className="transactions-page">

      <section className="welcome-section">
        <div>
          <h2>Transaction History</h2>
          <p>Manage and track all your income and expenses.</p>
        </div>

        <button className="primary-btn" onClick={openAddForm}>
          <Plus size={19} />
          Add Transaction
        </button>
      </section>

      {error && (
        <p className="empty-message">{error}</p>
      )}

      {/* Summary cards */}
      <section className="stats-grid">

        <div className="stat-card">
          <div className="stat-top">
            <span>Total Income</span>
            <div className="stat-icon blue">
              <ArrowDownRight size={21} />
            </div>
          </div>

          <h2>₹{totalIncome.toLocaleString("en-IN")}</h2>
          <p className="stat-note positive">Money received</p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Total Expenses</span>
            <div className="stat-icon red">
              <ArrowUpRight size={21} />
            </div>
          </div>

          <h2>₹{totalExpenses.toLocaleString("en-IN")}</h2>
          <p className="stat-note negative">Money spent</p>
        </div>

      </section>

      {/* Search and filter */}
      <section className="panel transactions-panel">

        <div className="panel-heading">
          <div>
            <h3>All Transactions</h3>
            <p>{filteredTransactions.length} transactions found</p>
          </div>
        </div>

        <div className="transaction-controls">

          <div className="search-box">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search by title or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Transactions</option>
            <option value="income">Income Only</option>
            <option value="expense">Expenses Only</option>
          </select>

        </div>

        {/* Transaction table */}
        <div className="transaction-table">

          <div className="table-header">
            <span>TRANSACTION</span>
            <span>CATEGORY</span>
            <span>DATE</span>
            <span>AMOUNT</span>
            <span>ACTION</span>
          </div>

          {loading ? (
            <p className="empty-message">Loading transactions...</p>
          ) : (
            filteredTransactions.map((t) => (
              <div className="transaction-row" key={t._id}>

                <div className="transaction-name">
                  <div className="transaction-icon">
                    {t.type === "income" ? (
                      <ArrowDownRight size={19} />
                    ) : (
                      <ArrowUpRight size={19} />
                    )}
                  </div>

                  <strong>{t.title}</strong>
                </div>

                <span className="category-text">
                  {t.category}
                </span>

                <span className="date-text">
                  {formatDate(t.date)}
                </span>

                <strong
                  className={
                    t.type === "income"
                      ? "amount-income"
                      : "amount-expense"
                  }
                >
                  {t.type === "income" ? "+" : "-"}
                  ₹{Number(t.amount).toLocaleString("en-IN")}
                </strong>

                <div className="transaction-actions">

                  <button
                    className="edit-btn"
                    title="Edit transaction"
                    onClick={() => openEditForm(t)}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    className="delete-btn"
                    title="Delete transaction"
                    onClick={() => handleDelete(t._id)}
                  >
                    <Trash2 size={16} />
                  </button>

                </div>

              </div>
            ))
          )}

          {!loading && filteredTransactions.length === 0 && (
            <p className="empty-message">
              No transactions found.
            </p>
          )}

        </div>

      </section>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="modal-overlay">

          <form
            className="transaction-form"
            onSubmit={handleSubmit}
          >

            <div className="modal-heading">
              <h2>
                {editingId ? "Edit Transaction" : "Add Transaction"}
              </h2>

              <button
                type="button"
                onClick={() => setShowForm(false)}
              >
                <X />
              </button>
            </div>

            <label>Transaction Title</label>

            <input
              required
              type="text"
              placeholder="e.g. Grocery Shopping"
              value={formData.title}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  title: e.target.value
                })
              }
            />

            <label>Amount (₹)</label>

            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Enter amount"
              value={formData.amount}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  amount: e.target.value
                })
              }
            />

            <label>Transaction Type</label>

            <select
              value={formData.type}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  type: e.target.value
                })
              }
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>

            <label>Category</label>

            <select
              value={formData.category}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  category: e.target.value
                })
              }
            >
              <option>Food</option>
              <option>Shopping</option>
              <option>Transport</option>
              <option>Housing</option>
              <option>Salary</option>
              <option>Education</option>
              <option>Entertainment</option>
              <option>Other</option>
            </select>

            <label>Date</label>

            <input
              required
              type="date"
              value={formData.date}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  date: e.target.value
                })
              }
            />

            <label>Description</label>

            <input
              type="text"
              placeholder="Optional description"
              value={formData.description}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  description: e.target.value
                })
              }
            />

            <button
              type="submit"
              className="primary-btn submit-btn"
            >
              {editingId ? "Update Transaction" : "Save Transaction"}
            </button>

          </form>

        </div>
      )}

    </div>
  );
}

export default Transactions;
