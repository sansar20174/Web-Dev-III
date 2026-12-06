import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Moon, Sun, Wallet, ShieldCheck, TrendingUp, PieChart } from "lucide-react";
import API from "../services/api";
import "../styles/Auth.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState(() =>
    new URLSearchParams(window.location.search).has("oauth_error")
      ? "GitHub sign-in could not be completed. Please try again."
      : ""
  );
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("fintrack-theme") || "light");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("oauth_error")) {
      window.history.replaceState(null, document.title, window.location.pathname);
    }
  }, []);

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
      const response = await API.post("/auth/login", formData);
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      navigate("/");
    } catch (error) {
      setError(error.response?.data?.message || "Login failed. Please try again.");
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
            <span className="auth-kicker">YOUR MONEY, IN FOCUS</span>
            <h1>Make every<br />rupee <span>count.</span></h1>
            <p>A clearer view of your spending, smarter budgets, and the progress you make every day.</p>
          </div>
          <div className="auth-feature-list">
            <div><span><TrendingUp size={18} /></span><p><strong>See the bigger picture</strong><small>Understand where your money goes.</small></p></div>
            <div><span><PieChart size={18} /></span><p><strong>Build better habits</strong><small>Keep your goals and budgets in reach.</small></p></div>
            <div><span><ShieldCheck size={18} /></span><p><strong>Your personal space</strong><small>Sign in to access your finance dashboard.</small></p></div>
          </div>
          <p className="auth-showcase-foot">A more intentional way to manage money.</p>
        </aside>

        <section className="auth-form-side">
          <div className="auth-card">
            <div className="auth-mobile-brand"><Wallet size={21} /> Fin<span>Track</span></div>
            <span className="auth-kicker">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p className="auth-subtitle">Pick up right where you left off.</p>

            {error && <div className="auth-error" role="alert">{error}</div>}

            <form onSubmit={handleSubmit}>
              <label htmlFor="login-email">Email address</label>
              <input id="login-email" type="email" name="email" placeholder="you@example.com"
                autoComplete="email" value={formData.email} onChange={handleChange} required />

              <label htmlFor="login-password">Password</label>
              <input id="login-password" type="password" name="password" placeholder="Enter your password"
                autoComplete="current-password" value={formData.password} onChange={handleChange} required />

              <button type="submit" disabled={loading}>
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <div className="auth-divider">OR CONTINUE WITH</div>
            <a className="auth-github-button" href={`${API_BASE_URL}/auth/github`}>
              Continue with GitHub
            </a>

            <p className="auth-link">New to FinTrack? <Link to="/register">Create an account</Link></p>
            <p className="auth-secure-note"><ShieldCheck size={14} /> Secure access to your personal dashboard</p>
          </div>
        </section>
      </section>
    </main>
  );
}

export default Login;
