import { useEffect, useState } from "react";
import {
  Users, UserRound, ShieldCheck, ReceiptText, Wallet,
  RefreshCw, AlertCircle
} from "lucide-react";
import { getAdminOverview } from "../services/adminService";
import "./AdminDashboard.css";

const statistics = [
  { key: "totalUsers", label: "Total users", icon: Users, note: "All registered accounts" },
  { key: "regularUsers", label: "Regular users", icon: UserRound, note: "Standard accounts" },
  { key: "adminUsers", label: "Administrators", icon: ShieldCheck, note: "Privileged accounts" },
  { key: "totalTransactions", label: "Transactions", icon: ReceiptText, note: "Across the platform" },
  { key: "totalBudgets", label: "Budgets", icon: Wallet, note: "Created across accounts" }
];

function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOverview() {
    try {
      setLoading(true);
      setError("");
      const data = await getAdminOverview();
      setOverview(data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load admin overview.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  return (
    <div className="admin-dashboard">
      <section className="admin-welcome">
        <div>
          <span className="admin-eyebrow">FINTRACK CONTROL CENTER</span>
          <h2>Admin overview</h2>
          <p>Monitor platform activity and manage registered accounts.</p>
        </div>
        <button className="admin-refresh-btn" type="button" onClick={loadOverview} disabled={loading}>
          <RefreshCw size={16} className={loading ? "admin-spinning" : ""} />
          Refresh
        </button>
      </section>

      {error && (
        <div className="admin-error" role="alert">
          <AlertCircle size={17} /> {error}
        </div>
      )}

      {loading && !overview ? (
        <div className="admin-state">Loading platform statistics...</div>
      ) : overview ? (
        <>
          <section className="admin-stat-grid">
            {statistics.map(({ key, label, icon: Icon, note }) => (
              <article className="admin-stat-card" key={key}>
                <div className="admin-stat-top">
                  <span>{label}</span>
                  <span className="admin-stat-icon"><Icon size={20} /></span>
                </div>
                <h3>{Number(overview[key] || 0).toLocaleString("en-IN")}</h3>
                <p>{note}</p>
              </article>
            ))}
          </section>

          <section className="admin-info-panel">
            <div className="admin-info-icon"><ShieldCheck size={22} /></div>
            <div>
              <h3>Administrator access enabled</h3>
              <p>You are viewing platform-wide statistics. Individual users continue to access only their own financial records.</p>
            </div>
          </section>
        </>
      ) : (
        <div className="admin-state">No overview data is available.</div>
      )}
    </div>
  );
}

export default AdminDashboard;
