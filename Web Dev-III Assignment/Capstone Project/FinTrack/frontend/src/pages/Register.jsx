import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Moon, Sun, Wallet, ShieldCheck, TrendingUp, PieChart } from "lucide-react";
import API from "../services/api";
import "../styles/Auth.css";

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("fintrack-theme") || "light");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("fintrack-theme", theme);
  }, [theme]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await API.post("/auth/register", formData);
      navigate("/login");
    } catch (error) {
      setError(error.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-container">
      <button className="auth-theme-toggle" type="button"
        onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
      </button>

      <section className="auth-layout">
        <aside className="auth-showcase">
          <div className="auth-brand">
            <span className="auth-brand-icon"><Wallet size={23} /></span>
            <span>Fin<span>Track</span></span>
          </div>
          <div className="auth-showcase-copy">
            <span className="auth-kicker">START WITH CLARITY</span>
            <h1>Your goals.<br />Your money.<br /><span>Your momentum.</span></h1>
            <p>Create your personal space to track spending, plan budgets, and make confident financial decisions.</p>
          </div>
          <div className="auth-feature-list">
            <div><span><TrendingUp size={18} /></span><p><strong>Track your progress</strong><small>See income, expenses and balance together.</small></p></div>
            <div><span><PieChart size={18} /></span><p><strong>Plan with purpose</strong><small>Set budgets that support your goals.</small></p></div>
            <div><span><ShieldCheck size={18} /></span><p><strong>One personal dashboard</strong><small>Your finance overview, all in one place.</small></p></div>
          </div>
          <p className="auth-showcase-foot">Small steps today. Better money habits tomorrow.</p>
        </aside>

        <section className="auth-form-side">
          <div className="auth-card">
            <div className="auth-mobile-brand"><Wallet size={21} /> Fin<span>Track</span></div>
            <span className="auth-kicker">GET STARTED</span>
            <h2>Create your account</h2>
            <p className="auth-subtitle">A fresh start for your financial wellbeing.</p>

            {error && <div className="auth-error" role="alert">{error}</div>}

            <form onSubmit={handleSubmit}>
              <label htmlFor="register-name">Full name</label>
              <input id="register-name" type="text" name="name" placeholder="Enter your full name"
                autoComplete="name" value={formData.name} onChange={handleChange} required />

              <label htmlFor="register-email">Email address</label>
              <input id="register-email" type="email" name="email" placeholder="you@example.com"
                autoComplete="email" value={formData.email} onChange={handleChange} required />

              <label htmlFor="register-password">Password</label>
              <input id="register-password" type="password" name="password" placeholder="At least 6 characters"
                autoComplete="new-password" value={formData.password} onChange={handleChange}
                minLength={6} required />

              <button type="submit" disabled={loading}>
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>

            <p className="auth-link">Already have an account? <Link to="/login">Sign in</Link></p>
            <p className="auth-secure-note"><ShieldCheck size={14} /> Your personal finance workspace starts here</p>
          </div>
        </section>
      </section>
    </main>
  );
}

export default Register;
