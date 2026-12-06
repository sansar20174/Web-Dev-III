import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Moon, Sun, UserRound, ShieldCheck, Monitor, LogOut, Palette, Check
} from "lucide-react";
import "../styles/Settings.css";

function readUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}") || {};
  } catch {
    return {};
  }
}

function Settings() {
  const navigate = useNavigate();
  const [user] = useState(readUser);
  const [theme, setTheme] = useState(() => (
    localStorage.getItem("fintrack-theme") === "light" ? "light" : "dark"
  ));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("fintrack-theme", theme);
    window.dispatchEvent(new CustomEvent("fintrack:theme-updated", {
      detail: { theme }
    }));
  }, [theme]);

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }

  return (
    <main className="settings-page">
      <section className="settings-intro">
        <div>
          <span className="settings-eyebrow">PREFERENCES & ACCOUNT</span>
          <h2>Settings</h2>
          <p>Make FinTrack feel right for the way you manage your money.</p>
        </div>
        <div className="settings-intro-icon"><Palette size={25} /></div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <span className="settings-heading-icon"><Monitor size={19} /></span>
          <div>
            <h3>Appearance</h3>
            <p>Choose how FinTrack looks on this device.</p>
          </div>
        </div>
        <div className="settings-theme-options">
          <button
            type="button"
            className={`settings-theme-option ${theme === "light" ? "selected" : ""}`}
            onClick={() => setTheme("light")}
            aria-pressed={theme === "light"}
          >
            <span className="settings-theme-preview light-preview"><Sun size={24} /></span>
            <span className="settings-theme-copy"><strong>Light mode</strong><small>Bright and clear</small></span>
            {theme === "light" && <Check className="settings-selected-check" size={18} />}
          </button>
          <button
            type="button"
            className={`settings-theme-option ${theme === "dark" ? "selected" : ""}`}
            onClick={() => setTheme("dark")}
            aria-pressed={theme === "dark"}
          >
            <span className="settings-theme-preview dark-preview"><Moon size={24} /></span>
            <span className="settings-theme-copy"><strong>Dark mode</strong><small>Comfortable in low light</small></span>
            {theme === "dark" && <Check className="settings-selected-check" size={18} />}
          </button>
        </div>
        <p className="settings-helper">Your appearance preference is saved automatically on this device.</p>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <span className="settings-heading-icon"><UserRound size={19} /></span>
          <div>
            <h3>Account information</h3>
            <p>Details associated with your signed-in account.</p>
          </div>
        </div>
        <div className="settings-account">
          <div className="settings-account-avatar">
            {(user.name || user.fullName || user.email || "U").charAt(0).toUpperCase()}
          </div>
          <div className="settings-account-details">
            <strong>{user.name || user.fullName || "FinTrack user"}</strong>
            <span>{user.email || "Email not available"}</span>
          </div>
          <span className="settings-account-status"><span /> Active</span>
        </div>
        <p className="settings-helper">Account details are shown from your current sign-in session. Profile editing is not connected to the backend yet.</p>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <span className="settings-heading-icon"><ShieldCheck size={19} /></span>
          <div>
            <h3>Security & session</h3>
            <p>Manage access to your FinTrack workspace.</p>
          </div>
        </div>
        <div className="settings-security-row">
          <div className="settings-security-symbol"><ShieldCheck size={20} /></div>
          <div className="settings-security-copy">
            <strong>Signed-in session</strong>
            <span>Your account is currently signed in on this device.</span>
          </div>
          <span className="settings-session-badge">Active</span>
        </div>
        <div className="settings-logout-row">
          <div>
            <strong>Sign out of FinTrack</strong>
            <span>This removes the saved login session from this browser.</span>
          </div>
          <button type="button" className="settings-logout-button" onClick={handleLogout}>
            <LogOut size={16} /> Log out
          </button>
        </div>
      </section>

      <p className="settings-footer">FinTrack · Personal finance, with more clarity.</p>
    </main>
  );
}

export default Settings;
