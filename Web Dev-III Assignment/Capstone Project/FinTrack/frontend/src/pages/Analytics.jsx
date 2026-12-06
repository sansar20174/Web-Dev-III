
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";

import { getTransactions } from "../services/transactionService";
import "../styles/Analytics.css";

function Analytics() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    let ignore = false;

    const loadTransactions = async () => {
      try {
        const data = await getTransactions();

        if (!ignore) {
          setTransactions(data || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to load analytics."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadTransactions();

    return () => {
      ignore = true;
    };
  }, []);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);

  const incomeTransactions = transactions.filter(
    (item) => item.type === "income"
  );

  const expenseTransactions = transactions.filter(
    (item) => item.type === "expense"
  );

  const totalIncome = incomeTransactions.reduce(
    (sum, item) => sum + Number(item.amount), 0
  );

  const totalExpenses = expenseTransactions.reduce(
    (sum, item) => sum + Number(item.amount), 0
  );

  const savings = totalIncome - totalExpenses;

  const availableYears = [
    ...new Set([
      new Date().getFullYear(),
      ...transactions.map((item) => new Date(item.date).getFullYear())
    ])
  ].sort((a, b) => b - a);

  // Monthly income and expense data for the selected year
  const monthlyData = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;

    const income = incomeTransactions
      .filter((item) => {
        const date = new Date(item.date);
        return date.getFullYear() === selectedYear && date.getMonth() + 1 === month;
      })
      .reduce((sum, item) => sum + Number(item.amount), 0);

    const expense = expenseTransactions
      .filter((item) => {
        const date = new Date(item.date);
        return date.getFullYear() === selectedYear && date.getMonth() + 1 === month;
      })
      .reduce((sum, item) => sum + Number(item.amount), 0);

    return {
      month: new Date(2000, index).toLocaleString("en-IN", {
        month: "short"
      }),
      income,
      expense
    };
  });

  // Category-wise expenses
  const categoryTotals = {};

  expenseTransactions.forEach((item) => {
    const category = item.category || "Other";

    categoryTotals[category] =
      (categoryTotals[category] || 0) + Number(item.amount);
  });

  const categoryData = Object.entries(categoryTotals)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const savingsRate = totalIncome > 0
    ? Math.round((savings / totalIncome) * 100)
    : 0;

  const averageExpense = expenseTransactions.length > 0
    ? totalExpenses / expenseTransactions.length
    : 0;

  const topExpenseCategory = categoryData[0];

  const hasYearlyActivity = monthlyData.some(
    (item) => item.income > 0 || item.expense > 0
  );

  const COLORS = [
    "#22c55e",
    "#3b82f6",
    "#f59e0b",
    "#a78bfa",
    "#ec4899",
    "#06b6d4",
    "#f97316",
    "#ef4444"
  ];

  if (loading) {
    return <div className="dashboard">Loading analytics...</div>;
  }

  return (
    <div className="dashboard analytics-page">
      <section className="analytics-heading">
        <div>
          <span className="analytics-eyebrow">YOUR MONEY, IN FOCUS</span>
          <h1>Financial Analytics</h1>
          <p>Understand your cash flow, spending patterns and savings at a glance.</p>
        </div>
        <label className="analytics-year-control">
          <span>Chart year</span>
          <select
            value={selectedYear}
            onChange={(event) => setSelectedYear(Number(event.target.value))}
          >
            {availableYears.map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </label>
      </section>

      {error && <p className="error-message">{error}</p>}

      {/* Summary Cards */}
      <section className="summary-grid">
        <div className="summary-card">
          <h3>Total Income</h3>
          <h2>{formatCurrency(totalIncome)}</h2>
        </div>

        <div className="summary-card">
          <h3>Total Expenses</h3>
          <h2>{formatCurrency(totalExpenses)}</h2>
        </div>

        <div className="summary-card">
          <h3>Net Savings</h3>
          <h2>{formatCurrency(savings)}</h2>
        </div>

        <div className="summary-card">
          <h3>Total Transactions</h3>
          <h2>{transactions.length}</h2>
        </div>
      </section>

      <section className="analytics-insights" aria-label="Spending insights">
        <article className="analytics-insight-card">
          <span className="insight-label">SAVINGS RATE</span>
          <strong>{savingsRate}%</strong>
          <p>Income retained after expenses</p>
        </article>

        <article className="analytics-insight-card">
          <span className="insight-label">TOP SPENDING CATEGORY</span>
          <strong>{topExpenseCategory?.name || "No data yet"}</strong>
          <p>
            {topExpenseCategory
              ? `${formatCurrency(topExpenseCategory.value)} spent`
              : "Add an expense to discover your top category"}
          </p>
        </article>

        <article className="analytics-insight-card">
          <span className="insight-label">AVERAGE EXPENSE</span>
          <strong>{formatCurrency(averageExpense)}</strong>
          <p>Per recorded expense transaction</p>
        </article>
      </section>

      {/* Monthly Income vs Expenses */}
      <section className="analytics-card">
        <div className="analytics-section-heading">
          <div>
            <h2>Monthly Income vs Expenses</h2>
            <p>Monthly cash flow comparison for {selectedYear}.</p>
          </div>
          <span className="analytics-chart-tag">{selectedYear}</span>
        </div>

        {hasYearlyActivity ? (
        <div className="analytics-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--chart-grid)"
              />
              <XAxis dataKey="month" stroke="var(--text-soft)" />
              <YAxis stroke="var(--text-soft)" />
              <Tooltip
                formatter={(value) => formatCurrency(value)}
                contentStyle={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-strong)",
                  borderRadius: "8px",
                  color: "var(--text-primary)"
                }}
              />
              <Legend />
              <Bar
                dataKey="income"
                name="Income"
                fill="#22c55e"
                radius={[5, 5, 0, 0]}
              />
              <Bar
                dataKey="expense"
                name="Expenses"
                fill="#ef4444"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        ) : (
          <div className="analytics-empty">No transactions recorded in {selectedYear}. Choose another year or add a transaction to see your cash flow.</div>
        )}
      </section>

      {/* Category Breakdown */}
      <section className="analytics-card">
        <div className="analytics-section-heading">
          <div>
            <h2>Expense by Category</h2>
            <p>All-time breakdown of your recorded expenses.</p>
          </div>
          <span className="analytics-chart-tag">ALL TIME</span>
        </div>

        {categoryData.length === 0 ? (
          <div className="analytics-empty">
            No expense transactions available yet.
          </div>
        ) : (
          <div className="analytics-chart pie-chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={110}
                  label
                >
                  {categoryData.map((item, index) => (
                    <Cell
                      key={item.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}

export default Analytics;