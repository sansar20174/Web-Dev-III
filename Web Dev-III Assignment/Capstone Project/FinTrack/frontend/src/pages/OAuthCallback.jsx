import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function OAuthCallback() {
  const navigate = useNavigate();
  const hasProcessedCallback = useRef(false);
  const [message, setMessage] = useState("Completing GitHub sign-in...");
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    // Prevent React Strict Mode from processing the same callback twice.
    if (hasProcessedCallback.current) return;
    hasProcessedCallback.current = true;

    try {
      const hash = window.location.hash;
      const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
      const token = params.get("token");
      const userValue = params.get("user");

      if (!token || !userValue) {
        throw new Error(
          "The callback URL did not contain the expected sign-in data. Please check the backend redirect."
        );
      }

      let user;
      try {
        user = JSON.parse(userValue);
      } catch {
        throw new Error("The user information returned by the backend could not be read.");
      }

      if (!user || !user.id || !user.role) {
        throw new Error("The returned user information is incomplete.");
      }

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      window.history.replaceState(null, document.title, window.location.pathname);
      navigate("/", { replace: true });
    } catch (error) {
      console.error("FinTrack OAuth callback diagnostic:", error);
      setMessage(error.message || "An unknown callback error occurred.");
      setHasError(true);
    }
  }, [navigate]);

  return (
    <main className="auth-container">
      <section className="auth-card">
        <h2>GitHub sign-in</h2>
        <p role="status">{message}</p>
        {hasError && (
          <p>
            <Link to="/login">Return to login</Link>
          </p>
        )}
      </section>
    </main>
  );
}

export default OAuthCallback;
