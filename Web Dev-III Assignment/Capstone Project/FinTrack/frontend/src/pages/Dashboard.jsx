import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Wallet, TrendingUp, TrendingDown, Plus, ArrowUpRight,
  ArrowDownRight, Search, Trash2, X, ShoppingBag, Utensils,
  Car, House, Briefcase, GraduationCap, Film, CircleDollarSign,
  PiggyBank, CalendarDays
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from "recharts";
import {
  getTransactions,
  addTransaction as saveTransaction,
  deleteTransaction as removeTransaction
} from "../services/transactionService";
import { getBudgets } from "../services/budgetService";
import "./Dashboard.css";

const currency = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0
}).format(Number(value) || 0);

const categoryIcons = {
  Food: Utensils, Shopping: ShoppingBag, Transport: Car,
  Housing: House, Salary: Briefcase, Education: GraduationCap,
  Entertainment: Film
};

const today = new Date();

function Dashboard() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: "", amount: "", category: "Food", type: "expense"
  });

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");
        const [transactionData, budgetData] = await Promise.all([
          getTransactions(),
          getBudgets(today.getMonth() + 1, today.getFullYear())
        ]);
        if (active) {
          setTransactions(transactionData || []);
          setBudgets(budgetData || []);
        }
      } catch (err) {
        if (active) setError(
          err.response?.data?.message || "Unable to load your financial overview."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => { active = false; };
  }, []);

  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const expenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const balance = income - expenses;

  const currentMonthExpenses = transactions.filter((item) => {
    const date = new Date(item.date);
    return item.type === "expense" &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  });
  const monthSpent = currentMonthExpenses.reduce(
    (sum, item) => sum + Number(item.amount), 0
  );
  const totalBudget = budgets.reduce(
    (sum, item) => sum + Number(item.monthlyLimit), 0
  );
  const remainingBudget = totalBudget - monthSpent;
  const budgetPercent = totalBudget > 0
    ? Math.min((monthSpent / totalBudget) * 100, 100) : 0;

  const chartData = useMemo(() => {
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth() - 5 + index, 1);
      const monthTransactions = transactions.filter((item) => {
        const transactionDate = new Date(item.date);
        return transactionDate.getMonth() === date.getMonth() &&
          transactionDate.getFullYear() === date.getFullYear();
      });
      return {
        month: date.toLocaleString("en-IN", { month: "short" }),
        income: monthTransactions
          .filter((item) => item.type === "income")
          .reduce((sum, item) => sum + Number(item.amount), 0),
        expense: monthTransactions
          .filter((item) => item.type === "expense")
          .reduce((sum, item) => sum + Number(item.amount), 0)
      };
    });
  }, [transactions]);

  const filteredTransactions = transactions
    .filter((item) => (item.title || "").toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  async function handleAddTransaction(event) {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");
      const saved = await saveTransaction({
        title: formData.title.trim(),
        amount: Number(formData.amount),
        category: formData.category,
        type: formData.type,
        date: new Date()
      });
      setTransactions((previous) => [saved, ...previous]);
      setFormData({ title: "", amount: "", category: "Food", type: "expense" });
      setShowForm(false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save transaction.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this transaction?")) return;
    try {
      await removeTransaction(id);
      setTransactions((previous) => previous.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete transaction.");
    }
  }

  return (
    <div className="dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">YOUR MONEY, IN FOCUS</span>
          <h2>Financial overview</h2>
          <p>Here’s what’s happening with your money.</p>
        </div>
        <button className="dashboard-primary-btn" onClick={() => setShowForm(true)}>
          <Plus size={18} /> Add transaction
        </button>
      </section>

      {error && <div className="dashboard-error" role="alert">{error}</div>}

      <section className="dashboard-stat-grid">
        <article className="dashboard-stat-card balance-stat">
          <div className="dashboard-stat-top">
            <span>Total balance</span><span className="dashboard-stat-icon"><Wallet size={20} /></span>
          </div>
          <h3>{currency(balance)}</h3>
          <p>Income minus expenses</p>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-top">
            <span>Total income</span><span className="dashboard-stat-icon income-icon"><TrendingUp size={20} /></span>
          </div>
          <h3>{currency(income)}</h3>
          <p><ArrowDownRight size={14} /> Money received</p>
        </article>
        <article className="dashboard-stat-card">
          <div className="dashboard-stat-top">
            <span>Total expenses</span><span className="dashboard-stat-icon expense-icon"><TrendingDown size={20} /></span>
          </div>
          <h3>{currency(expenses)}</h3>
          <p><ArrowUpRight size={14} /> Money spent</p>
        </article>
      </section>

      <section className="dashboard-main-grid">
        <article className="dashboard-panel dashboard-chart-panel">
          <div className="dashboard-panel-heading">
            <div><h3>Income vs expenses</h3><p>Your last six months of activity</p></div>
            <span className="dashboard-period"><CalendarDays size={14} /> 6 months</span>
          </div>
          <div className="dashboard-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} tickFormatter={(v) => v >= 1000 ? `₹${v / 1000}k` : `₹${v}`} />
                <Tooltip formatter={(value) => currency(value)} contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border-strong)", borderRadius: 16, color: "var(--text-primary)" }} />
                <Legend />
                <Line type="monotone" dataKey="income" name="Income" stroke="#3b82f6" strokeWidth={2.8} dot={{ r: 4, fill: "#3b82f6", stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="expense" name="Expenses" stroke="#18181b" strokeWidth={2.5} strokeDasharray="5 4" dot={{ r: 4, fill: "#18181b", stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="dashboard-panel dashboard-budget-panel">
          <div className="dashboard-panel-heading">
            <div><h3>Monthly budget</h3><p>{today.toLocaleString("en-IN", { month: "long", year: "numeric" })}</p></div>
            <span className="dashboard-budget-icon"><PiggyBank size={20} /></span>
          </div>
          {totalBudget > 0 ? (
            <>
              <div className="dashboard-budget-total">{currency(totalBudget)}</div>
              <span className="dashboard-muted-label">Total planned budget</span>
              <div className="dashboard-budget-progress"><span className="progress-stripe" style={{ width: `${budgetPercent}%` }} /></div>
              <div className="dashboard-budget-details">
                <span>{currency(monthSpent)} spent</span>
                <strong className={remainingBudget < 0 ? "over-budget" : ""}>
                  {remainingBudget < 0 ? `${currency(Math.abs(remainingBudget))} over` : `${currency(remainingBudget)} left`}
                </strong>
              </div>
              <p className="dashboard-budget-caption">{budgetPercent.toFixed(0)}% of your total budget used</p>
            </>
          ) : (
            <div className="dashboard-no-budget">
              <Wallet size={28} />
              <strong>No budget set yet</strong>
              <span>Create a monthly budget to track your spending.</span>
            </div>
          )}
          <button className="dashboard-secondary-btn" onClick={() => navigate("/budgets")}>Manage budgets</button>
        </article>
      </section>

      <section className="dashboard-panel dashboard-recent-panel">
        <div className="dashboard-panel-heading dashboard-recent-heading">
          <div><h3>Recent transactions</h3><p>Your latest financial activity</p></div>
          <div className="dashboard-recent-tools">
            <label className="dashboard-search">
              <Search size={16} />
              <input aria-label="Search transactions" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <button className="dashboard-text-btn" onClick={() => navigate("/transactions")}>View all <ArrowUpRight size={15} /></button>
          </div>
        </div>
        {loading ? <p className="dashboard-empty">Loading your transactions...</p> : (
          <div className="dashboard-transaction-list">
            {filteredTransactions.slice(0, 6).map((item) => {
              const Icon = categoryIcons[item.category] || CircleDollarSign;
              return (
                <div className="dashboard-transaction-row" key={item._id}>
                  <span className="dashboard-category-icon"><Icon size={18} /></span>
                  <span className="dashboard-transaction-title"><strong>{item.title}</strong><small>{item.category} · {new Date(item.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</small></span>
                  <strong className={item.type === "income" ? "dashboard-amount-income" : "dashboard-amount-expense"}>
                    {item.type === "income" ? "+" : "-"}{currency(item.amount)}
                  </strong>
                  <button className="dashboard-delete-btn" aria-label={`Delete ${item.title}`} onClick={() => handleDelete(item._id)}><Trash2 size={16} /></button>
                </div>
              );
            })}
            {filteredTransactions.length === 0 && <p className="dashboard-empty">No transactions found. Add your first transaction to get started.</p>}
          </div>
        )}
      </section>

      {showForm && (
        <div className="dashboard-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}>
          <form className="dashboard-modal" onSubmit={handleAddTransaction}>
            <div className="dashboard-modal-heading"><div><span className="dashboard-eyebrow">NEW ENTRY</span><h3>Add transaction</h3></div><button type="button" aria-label="Close" onClick={() => setShowForm(false)}><X size={20} /></button></div>
            <label>Transaction title<input required maxLength="80" placeholder="e.g. Grocery shopping" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} /></label>
            <label>Amount (₹)<input required type="number" min="0.01" step="0.01" placeholder="Enter amount" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} /></label>
            <div className="dashboard-form-row">
              <label>Type<select value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })}><option value="expense">Expense</option><option value="income">Income</option></select></label>
              <label>Category<select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>{["Food", "Shopping", "Transport", "Housing", "Salary", "Education", "Entertainment", "Other"].map((category) => <option key={category}>{category}</option>)}</select></label>
            </div>
            <div className="dashboard-modal-actions"><button type="button" className="dashboard-cancel-btn" onClick={() => setShowForm(false)}>Cancel</button><button className="dashboard-primary-btn" type="submit" disabled={saving}>{saving ? "Saving..." : "Save transaction"}</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
