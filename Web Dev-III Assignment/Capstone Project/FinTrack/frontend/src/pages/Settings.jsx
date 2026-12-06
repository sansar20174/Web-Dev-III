import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound, Bell, Wallet, Palette, ShieldCheck, Database, Info,
  Moon, Sun, LogOut, Download, LockKeyhole, Save, Check, AlertTriangle,
  Sparkles, ChevronRight, LoaderCircle
} from "lucide-react";
import API from "../services/api";
import "../styles/Settings.css";

const defaultPreferences = {
  notifications: { inApp: true, email: true, transactions: true, budgets: true, reminders: true },
  finance: { currency: "INR", dateFormat: "DD/MM/YYYY", monthStartDay: 1, defaultTransactionType: "expense" },
  appearance: { theme: "dark", accentColor: "gold", compactMode: false, animations: true }
};

const sections = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "finance", label: "Financial", icon: Wallet },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "data", label: "Data management", icon: Database },
  { id: "about", label: "About", icon: Info }
];

function Settings() {
  const navigate = useNavigate();
  const [active, setActive] = useState("profile");
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user") || "{}"); } catch { return {}; }
  });
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [profile, setProfile] = useState({ name: user.name || "", avatarUrl: "" });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    API.get("/settings")
      .then(({ data }) => {
        if (!mounted) return;
        const account = data.user;
        setUser(account);
        setProfile({ name: account.name || "", avatarUrl: account.avatarUrl || "" });
        setPreferences({
          notifications: { ...defaultPreferences.notifications, ...(account.preferences?.notifications || {}) },
          finance: { ...defaultPreferences.finance, ...(account.preferences?.finance || {}) },
          appearance: { ...defaultPreferences.appearance, ...(account.preferences?.appearance || {}) }
        });
      })
      .catch((err) => setError(err.response?.data?.message || "Could not load settings. Please refresh the page."))
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const theme = preferences.appearance.theme;
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("fintrack-theme", theme);
    window.dispatchEvent(new CustomEvent("fintrack:theme-updated", { detail: { theme } }));
    document.documentElement.dataset.accent = preferences.appearance.accentColor;
    document.documentElement.dataset.compact = String(preferences.appearance.compactMode);
    document.documentElement.dataset.animations = String(preferences.appearance.animations);
  }, [preferences.appearance.theme]);

  const notify = (text, type = "success") => {
    setMessage({ text, type });
    window.setTimeout(() => setMessage({ text: "", type: "" }), 4000);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await API.patch("/settings/profile", profile);
      setUser(data.user);
      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      localStorage.setItem("user", JSON.stringify({ ...stored, name: data.user.name }));
      window.dispatchEvent(new Event("storage"));
      notify("Your profile has been updated.");
    } catch (err) {
      notify(err.response?.data?.message || "Could not update profile.", "error");
    } finally { setSaving(false); }
  };

  const savePreferences = async (group, values) => {
    const next = { ...preferences, [group]: { ...preferences[group], ...values } };
    setPreferences(next);
    setSaving(true);
    try {
      await API.patch("/settings/preferences", { [group]: values });
      notify("Preferences saved successfully.");
    } catch (err) {
      setPreferences(preferences);
      notify(err.response?.data?.message || "Could not save preferences.", "error");
    } finally { setSaving(false); }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) return notify("New passwords do not match.", "error");
    if (passwords.newPassword.length < 8) return notify("Use at least 8 characters for your new password.", "error");
    setSaving(true);
    try {
      const { data } = await API.patch("/settings/password", {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword
      });
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      notify(data.message);
    } catch (err) {
      notify(err.response?.data?.message || "Could not change password.", "error");
    } finally { setSaving(false); }
  };

  const exportData = async () => {
    setSaving(true);
    try {
      const { data } = await API.get("/settings/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "fintrack-data-export.json";
      link.click();
      URL.revokeObjectURL(url);
      notify("Your FinTrack data export is ready.");
    } catch (err) {
      notify(err.response?.data?.message || "Could not export data.", "error");
    } finally { setSaving(false); }
  };

  const deleteAccount = async (event) => {
    event.preventDefault();
    if (deleteConfirmation !== "DELETE MY ACCOUNT") return notify("Enter the confirmation phrase exactly.", "error");
    if (user.hasPassword && !deletePassword) {
      return notify("Enter your current password to continue.", "error");
    }
    const confirmed = window.confirm("This permanently deletes your FinTrack account, transactions, budgets and notifications. This cannot be undone. Continue?");
    if (!confirmed) return;
    setSaving(true);
    try {
      await API.delete("/settings/account", {
        data: { confirmation: deleteConfirmation, password: deletePassword }
      });
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/register", { replace: true });
    } catch (err) {
      notify(err.response?.data?.message || "Could not delete account.", "error");
    } finally { setSaving(false); }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const update = (group, key, value) => savePreferences(group, { [key]: value });
  const activeSection = sections.find((item) => item.id === active);

  if (loading) return <main className="settings-page settings-loading"><LoaderCircle className="settings-spinner" /><span>Loading your preferences...</span></main>;

  return (
    <main className="settings-page">
      <header className="settings-hero">
        <div>
          <span className="settings-eyebrow"><Sparkles size={13} /> YOUR WORKSPACE</span>
          <h1>Settings <em>& preferences</em></h1>
          <p>Fine-tune your FinTrack experience, one detail at a time.</p>
        </div>
        <div className="settings-hero-mark"><Palette size={26} /></div>
      </header>

      {message.text && <div className={`settings-toast ${message.type}`} role="status">{message.type === "error" ? <AlertTriangle size={17} /> : <Check size={17} />}{message.text}</div>}
      {error && <div className="settings-toast error"><AlertTriangle size={17} />{error}</div>}

      <div className="settings-layout">
        <aside className="settings-sidebar">
          <span className="settings-sidebar-label">PREFERENCES</span>
          {sections.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" className={`settings-nav-item ${active === id ? "active" : ""}`} onClick={() => setActive(id)}>
              <Icon size={17} /><span>{label}</span><ChevronRight size={15} className="settings-nav-arrow" />
            </button>
          ))}
          <div className="settings-sidebar-account">
            <div className="settings-avatar">{(user.name || user.email || "U").charAt(0).toUpperCase()}</div>
            <div><strong>{user.name || "FinTrack user"}</strong><small>{user.role || "user"} account</small></div>
          </div>
        </aside>

        <section className="settings-content">
          <div className="settings-content-heading">
            <div><span className="settings-eyebrow">ACCOUNT CONTROL</span><h2>{activeSection?.label}</h2></div>
            {saving && <span className="settings-saving"><LoaderCircle size={14} /> Saving</span>}
          </div>

          {active === "profile" && <>
            <div className="settings-card">
              <div className="settings-card-title"><UserRound size={18} /><div><h3>Personal information</h3><p>Keep your account details up to date.</p></div></div>
              <form onSubmit={saveProfile} className="settings-form">
                <label>Display name<input value={profile.name} maxLength={60} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required /></label>
                <label>Email address<input value={user.email || ""} readOnly disabled /><small>Email address cannot be changed.</small></label>
                <label>Profile image URL <span className="settings-optional">OPTIONAL</span><input type="url" placeholder="https://example.com/avatar.jpg" value={profile.avatarUrl} onChange={(e) => setProfile({ ...profile, avatarUrl: e.target.value })} /></label>
                <button className="settings-primary-button" disabled={saving}><Save size={16} /> Save profile</button>
              </form>
            </div>
            <div className="settings-card settings-inline-card"><div><h3>Account type</h3><p>Your current FinTrack access level.</p></div><span className="settings-value-pill">{user.role || "user"}</span></div>
          </>}

          {active === "notifications" && <div className="settings-card">
            <div className="settings-card-title"><Bell size={18} /><div><h3>Notification preferences</h3><p>Choose which updates reach you and how.</p></div></div>
            {[
              ["inApp", "In-app notifications", "Show alerts inside your FinTrack workspace."],
              ["email", "Email notifications", "Receive transaction updates by email."],
              ["transactions", "Transaction activity", "Notify when income or expenses are recorded."],
              ["budgets", "Budget alerts", "Receive alerts when you approach a budget limit."],
              ["reminders", "Financial reminders", "Keep reminders enabled for important money tasks."]
            ].map(([key, title, desc]) => <ToggleRow key={key} title={title} description={desc} checked={preferences.notifications[key]} onChange={(value) => update("notifications", key, value)} />)}
          </div>}

          {active === "finance" && <div className="settings-card">
            <div className="settings-card-title"><Wallet size={18} /><div><h3>Financial preferences</h3><p>Set how money and dates appear in your workspace.</p></div></div>
            <div className="settings-form settings-two-columns">
              <label>Display currency<select value={preferences.finance.currency} onChange={(e) => update("finance", "currency", e.target.value)}><option value="INR">INR · Indian Rupee (₹)</option><option value="USD">USD · US Dollar ($)</option><option value="EUR">EUR · Euro (€)</option><option value="GBP">GBP · British Pound (£)</option></select></label>
              <label>Date format<select value={preferences.finance.dateFormat} onChange={(e) => update("finance", "dateFormat", e.target.value)}><option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option></select></label>
              <label>Monthly budget starts on<select value={preferences.finance.monthStartDay} onChange={(e) => update("finance", "monthStartDay", Number(e.target.value))}>{Array.from({ length: 28 }, (_, i) => <option key={i + 1} value={i + 1}>Day {i + 1}</option>)}</select></label>
              <label>Default transaction type<select value={preferences.finance.defaultTransactionType} onChange={(e) => update("finance", "defaultTransactionType", e.target.value)}><option value="expense">Expense</option><option value="income">Income</option></select></label>
            </div>
            <p className="settings-note">Currency and date preferences are saved to your account. Existing transaction amounts are not converted automatically.</p>
          </div>}

          {active === "appearance" && <div className="settings-card">
            <div className="settings-card-title"><Palette size={18} /><div><h3>Appearance & experience</h3><p>Make the interface feel like your own.</p></div></div>
            <div className="settings-appearance-choice">
              <button type="button" className={preferences.appearance.theme === "dark" ? "chosen" : ""} onClick={() => update("appearance", "theme", "dark")}><span className="settings-theme-swatch swatch-dark"><Moon size={22} /></span><strong>Luxury dark</strong><small>Black, bronze & gold</small></button>
              <button type="button" className={preferences.appearance.theme === "light" ? "chosen" : ""} onClick={() => update("appearance", "theme", "light")}><span className="settings-theme-swatch swatch-light"><Sun size={22} /></span><strong>Light mode</strong><small>Bright & minimal</small></button>
            </div>
            <div className="settings-setting-row"><div><strong>Accent colour</strong><small>Choose your interface highlight.</small></div><select value={preferences.appearance.accentColor} onChange={(e) => update("appearance", "accentColor", e.target.value)}><option value="gold">Champagne gold</option><option value="bronze">Warm bronze</option><option value="emerald">Emerald</option></select></div>
            <ToggleRow title="Compact layout" description="Reduce spacing to fit more information on screen." checked={preferences.appearance.compactMode} onChange={(value) => update("appearance", "compactMode", value)} />
            <ToggleRow title="Interface animations" description="Enable subtle transitions and motion effects." checked={preferences.appearance.animations} onChange={(value) => update("appearance", "animations", value)} />
          </div>}

          {active === "security" && <>
            <div className="settings-card">
              <div className="settings-card-title"><LockKeyhole size={18} /><div><h3>Change password</h3><p>Use a strong password you do not reuse elsewhere.</p></div></div>
              {user.githubId && !user.password ? <p className="settings-note">This account uses GitHub sign-in. Password changes are not available for this account.</p> : <form onSubmit={changePassword} className="settings-form">
                <label>Current password<input type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} required /></label>
                <label>New password<input type="password" autoComplete="new-password" minLength={8} value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} required /><small>At least 8 characters.</small></label>
                <label>Confirm new password<input type="password" autoComplete="new-password" value={passwords.confirmPassword} onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })} required /></label>
                <button className="settings-primary-button" disabled={saving}><LockKeyhole size={16} /> Update password</button>
              </form>}
            </div>
            <div className="settings-card">
              <div className="settings-card-title"><ShieldCheck size={18} /><div><h3>Current session</h3><p>This browser is currently signed in to FinTrack.</p></div></div>
              <div className="settings-session-line"><span className="settings-online-dot" /> Active session <span className="settings-value-pill">JWT protected</span></div>
              <button className="settings-secondary-button" onClick={logout}><LogOut size={16} /> Sign out of this device</button>
            </div>
            <div className="settings-card settings-danger-card">
              <div className="settings-card-title"><AlertTriangle size={18} /><div><h3>Delete account</h3><p>Permanently remove your account and all associated financial records.</p></div></div>
              <form onSubmit={deleteAccount} className="settings-form">
                {user.hasPassword && <label>Current password<input type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} required /></label>}
                <label>Type DELETE MY ACCOUNT to confirm<input value={deleteConfirmation} onChange={(e) => setDeleteConfirmation(e.target.value)} placeholder="DELETE MY ACCOUNT" required /></label>
                <button className="settings-danger-button" disabled={saving}><AlertTriangle size={16} /> Permanently delete account</button>
              </form>
            </div>
          </>}

          {active === "data" && <div className="settings-card">
            <div className="settings-card-title"><Database size={18} /><div><h3>Your financial data</h3><p>Take a copy of the information stored in your FinTrack account.</p></div></div>
            <div className="settings-export-panel"><div className="settings-export-icon"><Download size={22} /></div><div><strong>Download your data</strong><p>Export your profile, preferences, transactions, budgets and notifications as a JSON file.</p></div></div>
            <button className="settings-primary-button" onClick={exportData} disabled={saving}><Download size={16} /> Export my data</button>
            <p className="settings-note">Your export is generated securely after you sign in. Keep the downloaded file private because it contains personal financial information.</p>
          </div>}

          {active === "about" && <div className="settings-card">
            <div className="settings-about-brand"><div className="settings-about-icon"><Wallet size={27} /></div><div><h3>FinTrack</h3><span>PERSONAL FINANCE, WITH MORE CLARITY</span></div></div>
            <div className="settings-about-row"><span>Application</span><strong>FinTrack</strong></div>
            <div className="settings-about-row"><span>Version</span><strong>1.0.0</strong></div>
            <div className="settings-about-row"><span>Account role</span><strong>{user.role || "user"}</strong></div>
            <div className="settings-about-row"><span>Signed in as</span><strong>{user.email}</strong></div>
            <p className="settings-note">FinTrack helps you track income, expenses, budgets and financial activity in one place.</p>
          </div>}
        </section>
      </div>
      <p className="settings-footer">FINTRACK <span>·</span> YOUR FINANCES, YOUR CONTROL</p>
    </main>
  );
}

function ToggleRow({ title, description, checked, onChange }) {
  return <div className="settings-toggle-row"><div><strong>{title}</strong><small>{description}</small></div><button type="button" role="switch" aria-checked={Boolean(checked)} className={`settings-switch ${checked ? "on" : ""}`} onClick={() => onChange(!checked)}><span /></button></div>;
}

export default Settings;
