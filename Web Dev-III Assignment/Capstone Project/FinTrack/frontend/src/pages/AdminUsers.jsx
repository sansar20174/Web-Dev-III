import { useEffect, useState } from "react";
import { RefreshCw, Search, Users, ShieldCheck, UserRound, AlertCircle } from "lucide-react";
import { getAdminUsers } from "../services/adminService";
import "./AdminUsers.css";

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadUsers() {
    try {
      setLoading(true);
      setError("");
      const data = await getAdminUsers();
      setUsers(data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load user accounts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = users.filter((user) =>
    [user.name, user.email, user.role].some((value) =>
      String(value || "").toLowerCase().includes(search.toLowerCase())
    )
  );

  return (
    <div className="admin-users-page">
      <section className="admin-users-heading">
        <div>
          <span className="admin-eyebrow">ACCOUNT DIRECTORY</span>
          <h2>User management</h2>
          <p>View registered FinTrack accounts and their access roles.</p>
        </div>
        <button className="admin-refresh-btn" type="button" onClick={loadUsers} disabled={loading}>
          <RefreshCw size={16} /> Refresh
        </button>
      </section>

      <section className="admin-users-summary">
        <span className="admin-users-summary-icon"><Users size={20} /></span>
        <div><strong>{users.length}</strong><small>Registered accounts</small></div>
      </section>

      {error && <div className="admin-error" role="alert"><AlertCircle size={17} />{error}</div>}

      <section className="admin-users-panel">
        <div className="admin-users-toolbar">
          <div><h3>All accounts</h3><p>Account details are shown without password information.</p></div>
          <label className="admin-users-search">
            <Search size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users..." aria-label="Search users" />
          </label>
        </div>

        {loading ? <div className="admin-state">Loading user accounts...</div> : (
          <div className="admin-users-table-wrap">
            <table className="admin-users-table">
              <thead><tr><th>USER</th><th>EMAIL</th><th>ROLE</th><th>JOINED</th></tr></thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user._id}>
                    <td><span className="admin-user-name"><span className="admin-user-avatar">{(user.name || "U").charAt(0).toUpperCase()}</span><strong>{user.name}</strong></span></td>
                    <td>{user.email}</td>
                    <td><span className={user.role === "admin" ? "admin-role-badge" : "user-role-badge"}>{user.role === "admin" ? <ShieldCheck size={13} /> : <UserRound size={13} />}{user.role}</span></td>
                    <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && <tr><td colSpan="4" className="admin-users-empty">No matching accounts found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminUsers;
