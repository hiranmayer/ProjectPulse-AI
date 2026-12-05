import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Activity from "lucide-react/icons/activity";
import ArrowRight from "lucide-react/icons/arrow-right";
import BriefcaseBusiness from "lucide-react/icons/briefcase-business";
import CheckCircle2 from "lucide-react/icons/circle-check";
import CircleAlert from "lucide-react/icons/circle-alert";
import Clock3 from "lucide-react/icons/clock-3";
import FolderKanban from "lucide-react/icons/folder-kanban";
import LoaderCircle from "lucide-react/icons/loader-circle";
import RefreshCw from "lucide-react/icons/refresh-cw";
import Wallet from "lucide-react/icons/wallet";
import { listProjects } from "../api/projects";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../utils/apiErrors";

function toMinorUnits(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

function formatCurrency(minorUnits) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(minorUnits / 100);
}

function StatCard({ label, value, icon: Icon, tone }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)]">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`grid size-10 place-items-center rounded-xl ${tone}`}>
          <Icon aria-hidden="true" size={19} />
        </span>
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight text-slate-950">{value}</p>
    </article>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    listProjects()
      .then((data) => {
        if (!cancelled) setProjects(data);
      })
      .catch((error) => {
        if (!cancelled) {
          setLoadError(getApiErrorMessage(error, "Check your connection and try again."));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [refreshVersion]);

  const statistics = useMemo(
    () =>
      projects.reduce(
        (totals, project) => {
          totals.total += 1;
          if (project.status === "active") totals.active += 1;
          totals.plannedBudget += toMinorUnits(project.planned_budget);
          totals.reportedActualCost += toMinorUnits(project.actual_cost);
          return totals;
        },
        { total: 0, active: 0, plannedBudget: 0, reportedActualCost: 0 },
      ),
    [projects],
  );

  const displayValue = (value) => (loading || loadError ? "—" : value);
  const retryLoad = () => {
    setLoading(true);
    setLoadError("");
    setRefreshVersion((version) => version + 1);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--theme-page)] text-slate-900">
      <main className="mx-auto max-w-7xl px-4 pb-14 pt-7 sm:px-6 sm:pt-10 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-sage-600">
              Portfolio overview
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Dashboard
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Welcome back, {user?.name || "there"}. Review your project portfolio at a glance.
            </p>
          </div>
          <Link
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-sage-600/20 transition hover:bg-[var(--theme-accent-button-hover)] focus:outline-none focus:ring-4 focus:ring-sage-200"
            to="/projects"
          >
            <BriefcaseBusiness aria-hidden="true" size={17} />
            View projects
          </Link>
        </div>

        {loadError && (
          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <span>{loadError}</span>
            <button
              className="inline-flex shrink-0 items-center gap-2 self-start font-semibold text-danger-800 hover:text-danger-950 sm:self-auto"
              onClick={retryLoad}
              type="button"
            >
              <RefreshCw aria-hidden="true" size={15} />
              Try again
            </button>
          </div>
        )}

        <section aria-label="Portfolio statistics" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={FolderKanban}
            label="Total projects"
            tone="bg-sage-50 text-sage-600"
            value={displayValue(statistics.total)}
          />
          <StatCard
            icon={Clock3}
            label="Active projects"
            tone="bg-sage-50 text-sage-600"
            value={displayValue(statistics.active)}
          />
          <StatCard
            icon={Wallet}
            label="Planned budget"
            tone="bg-sage-50 text-sage-600"
            value={displayValue(formatCurrency(statistics.plannedBudget))}
          />
          <StatCard
            icon={CheckCircle2}
            label="Reported actual cost"
            tone="bg-sage-50 text-sage-600"
            value={displayValue(formatCurrency(statistics.reportedActualCost))}
          />
        </section>
        <p className="mt-3 text-xs text-slate-500">
          Actual cost comes from each project record; expense records are tracked separately.
        </p>

        {loading ? (
          <div className="mt-8 grid min-h-48 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)]">
            <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
              <LoaderCircle aria-hidden="true" className="animate-spin text-sage-600" size={19} />
              Loading your project overview...
            </div>
          </div>
        ) : !loadError && projects.length === 0 ? (
          <section className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-12 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sage-50 text-sage-600">
              <FolderKanban aria-hidden="true" size={22} />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-950">Start with your first project</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Create a project to begin tracking delivery, budgets, tasks, and risks.
            </p>
            <Link
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--theme-accent-button-hover)]"
              to="/projects"
            >
              <BriefcaseBusiness aria-hidden="true" size={17} />
              Create a project
            </Link>
          </section>
        ) : !loadError ? (
          <section className="mt-8">
            <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">Project intelligence</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Explore performance views based on your recorded project data.
                </p>
              </div>
              <Link className="inline-flex items-center gap-1 text-sm font-semibold text-sage-700 hover:text-sage-900" to="/analytics">
                Open analytics
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <Link
                className="group rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm transition hover:border-sage-200 hover:shadow-md sm:p-6"
                to="/analytics"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-sage-50 text-sage-600">
                  <Activity aria-hidden="true" size={19} />
                </span>
                <h3 className="mt-4 font-semibold text-slate-950">Project analytics</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Review tasks, expenses, risks, and supported EVM metrics for a selected project.
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-sage-700 group-hover:text-sage-900">
                  View analytics
                  <ArrowRight aria-hidden="true" size={15} />
                </span>
              </Link>
              <Link
                className="group rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm transition hover:border-sage-200 hover:shadow-md sm:p-6"
                to="/evm"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-sage-50 text-sage-700">
                  <CircleAlert aria-hidden="true" size={19} />
                </span>
                <h3 className="mt-4 font-semibold text-slate-950">Earned Value Management</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Compare project cost and schedule indicators where the available baseline supports them.
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-sage-700 group-hover:text-sage-900">
                  View EVM
                  <ArrowRight aria-hidden="true" size={15} />
                </span>
              </Link>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
