
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../utils/apiErrors";
import ThemeToggle from "../components/ThemeToggle";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      await register(form.name, form.email, form.password);
      navigate("/login", {
        state: { message: "Account created! Please sign in." },
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Registration failed."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--theme-page)] px-4 text-[var(--theme-text-primary)]">
      <ThemeToggle className="auth-theme-toggle" />
      <div className="w-full max-w-md rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-raised)] p-8">
        <h1 className="text-3xl font-bold">
          ProjectPulse <span className="text-sage-700">AI</span>
        </h1>
        <p className="mt-2 text-slate-400">Create your account.</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <label className="block text-sm text-[var(--theme-text-secondary)]" htmlFor="register-name">
            Full name
            <input
              autoComplete="name"
              className="mt-2 w-full rounded-lg bg-[var(--theme-input)] px-3 py-[11px] text-[var(--theme-text-primary)]"
              id="register-name"
              minLength={2}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              value={form.name}
            />
          </label>

          <label className="block text-sm text-[var(--theme-text-secondary)]" htmlFor="register-email">
            Email address
            <input
              autoComplete="email"
              className="mt-2 w-full rounded-lg bg-[var(--theme-input)] px-3 py-[11px] text-[var(--theme-text-primary)]"
              id="register-email"
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              type="email"
              value={form.email}
            />
          </label>

          <label className="block text-sm text-[var(--theme-text-secondary)]" htmlFor="register-password">
            Password
            <input
              autoComplete="new-password"
              className="mt-2 w-full rounded-lg bg-[var(--theme-input)] px-3 py-[11px] text-[var(--theme-text-primary)]"
              id="register-password"
              minLength={8}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              type="password"
              value={form.password}
            />
            <span className="mt-1 block text-xs text-slate-400">Use at least 8 characters.</span>
          </label>

          {error && <p className="text-sm text-danger-600" role="alert">{error}</p>}

          <button
            disabled={loading}
            className="w-full rounded-lg bg-sage-800 p-3 font-semibold text-[var(--theme-on-accent)] hover:bg-[var(--theme-accent-button-hover)] disabled:opacity-50"
            type="submit"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already registered?{" "}
          <Link to="/login" className="text-sage-700">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
