
import { useAuth } from "../context/AuthContext";

const stats = [
  { label: "Total Projects", value: "0", icon: "📁" },
  { label: "Active Tasks", value: "0", icon: "✓" },
  { label: "Budget Used", value: "₹0", icon: "₹" },
  { label: "Open Risks", value: "0", icon: "⚠" },
];

export default function Dashboard() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="flex items-center justify-between border-b border-slate-800 px-8 py-5">
        <h1 className="text-2xl font-bold">
          ProjectPulse <span className="text-blue-400">AI</span>
        </h1>

        <div className="flex items-center gap-4">
          <span className="text-slate-300">{user?.name}</span>
          <button
            onClick={logout}
            className="rounded-lg bg-red-600 px-4 py-2 hover:bg-red-500"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-8">
        <h2 className="text-3xl font-bold">Dashboard</h2>
        <p className="mt-2 text-slate-400">
          Welcome back, {user?.name}. Here's your project overview.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <p className="text-slate-400">{stat.label}</p>
              <p className="mt-4 text-3xl font-bold">
                {stat.icon} {stat.value}
              </p>
            </div>
          ))}
        </div>

        <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h3 className="text-xl font-semibold">Project Intelligence</h3>
          <p className="mt-2 text-slate-400">
            Your project risk predictions, budget forecasts, and optimization
            insights will appear here.
          </p>
        </section>
      </main>
    </div>
  );
}
