
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../utils/apiErrors";
import ThemeToggle from "../components/ThemeToggle";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const successMessage = location.state?.message;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(getApiErrorMessage(err, "Login failed. Try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--theme-page)] px-4 text-[var(--theme-text-primary)]">
      <ThemeToggle className="auth-theme-toggle" />
      <div className="w-full max-w-md rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-raised)] p-8 shadow-xl">
        <h1 className="text-3xl font-bold tracking-tight">
          ProjectPulse <span className="text-sage-700">AI</span>
        </h1>

        <p className="mt-2 text-slate-400">
          Sign in to manage your projects intelligently.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {successMessage && (
            <p className="rounded-lg border border-sage-200 bg-sage-50 px-3 py-2 text-sm text-sage-700" role="status">
              {successMessage}
            </p>
          )}

          <div>
            <label className="mb-2 block text-sm text-[var(--theme-text-secondary)]" htmlFor="login-email">
              Email address
            </label>
            <input
              autoComplete="email"
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[var(--theme-border)] bg-[var(--theme-input)] px-4 py-3 outline-none focus:border-sage-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-[var(--theme-text-secondary)]" htmlFor="login-password">
              Password
            </label>
            <input
              autoComplete="current-password"
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-[var(--theme-border)] bg-[var(--theme-input)] px-4 py-3 outline-none focus:border-sage-500"
            />
          </div>

          {error && <p className="text-sm text-danger-600" role="alert">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-sage-800 py-3 font-semibold text-[var(--theme-on-accent)] transition hover:bg-[var(--theme-accent-button-hover)] disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Don't have an account?{" "}
          <Link to="/register" className="text-sage-700 hover:underline">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}
