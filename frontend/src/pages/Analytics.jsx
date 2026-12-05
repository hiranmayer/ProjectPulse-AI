import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Activity from "lucide-react/icons/activity";
import CalendarDays from "lucide-react/icons/calendar-days";
import CircleAlert from "lucide-react/icons/circle-alert";
import CircleHelp from "lucide-react/icons/circle-help";
import CircleDollarSign from "lucide-react/icons/circle-dollar-sign";
import LoaderCircle from "lucide-react/icons/loader-circle";
import RefreshCw from "lucide-react/icons/refresh-cw";
import ShieldAlert from "lucide-react/icons/shield-alert";
import Wallet from "lucide-react/icons/wallet";
import { getProjectAnalytics } from "../api/analytics";
import { listProjects } from "../api/projects";
import { getApiErrorMessage as getErrorMessage } from "../utils/apiErrors";

const COLORS = [
  "var(--theme-chart-1)",
  "var(--theme-chart-2)",
  "var(--theme-chart-3)",
  "var(--theme-chart-4)",
  "var(--theme-chart-5)",
  "var(--theme-chart-6)",
  "var(--theme-chart-7)",
];
const MONEY_FORMATTER = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const RATIO_FORMATTER = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 4,
});
const MONTH_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  year: "numeric",
});
const CHART_TOOLTIP_STYLE = {
  border: "1px solid var(--theme-border)",
  borderRadius: "12px",
  backgroundColor: "var(--theme-chart-tooltip)",
  color: "var(--theme-text-primary)",
  fontSize: "12px",
};
const CHART_TICK_STYLE = { fill: "var(--theme-chart-axis)", fontSize: 11 };
const CHART_LEGEND_STYLE = { color: "var(--theme-text-secondary)" };

const EVM_METRICS = [
  { key: "bac", label: "Budget at Completion (BAC)", kind: "money" },
  { key: "ac", label: "Actual Cost (AC)", kind: "money" },
  { key: "pv", label: "Planned Value (PV)", kind: "money" },
  { key: "ev", label: "Earned Value (EV)", kind: "money" },
  { key: "cv", label: "Cost Variance (CV)", kind: "money" },
  { key: "sv", label: "Schedule Variance (SV)", kind: "money" },
  { key: "cpi", label: "Cost Performance Index (CPI)", kind: "ratio" },
  { key: "spi", label: "Schedule Performance Index (SPI)", kind: "ratio" },
  { key: "eac", label: "Estimate at Completion (EAC)", kind: "money" },
  { key: "etc", label: "Estimate to Complete (ETC)", kind: "money" },
  { key: "vac", label: "Variance at Completion (VAC)", kind: "money" },
];

function formatMoney(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return null;
  return MONEY_FORMATTER.format(Number(value));
}

function formatRatio(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return null;
  return RATIO_FORMATTER.format(Number(value));
}

function formatDate(value) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function formatMonth(year, month) {
  return MONTH_FORMATTER.format(new Date(year, month - 1, 1));
}

function StatCard({ label, value, icon: Icon, tone, helper }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)]">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`grid size-10 place-items-center rounded-xl ${tone}`}>
          <Icon aria-hidden="true" size={19} />
        </span>
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight text-slate-950">{value}</p>
      {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
    </article>
  );
}

function OverviewMetric({ label, value, kind = "money" }) {
  const formattedValue = kind === "percent"
    ? formatRatio(value)
    : formatMoney(value);

  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1.5 text-sm font-semibold text-slate-900">
        {formattedValue === null
          ? "Unavailable"
          : `${formattedValue}${kind === "percent" ? "%" : " units"}`}
      </dd>
    </div>
  );
}

function MetricCard({ label, value, kind }) {
  const formattedValue = value === null || value === undefined
    ? null
    : kind === "ratio"
      ? formatRatio(value)
      : formatMoney(value);

  return (
    <article className="rounded-xl border border-slate-200 bg-[var(--theme-surface)] p-4">
      <p className="text-xs font-medium leading-5 text-slate-500">{label}</p>
      <p className={`mt-2 text-lg font-semibold ${formattedValue === null ? "text-slate-500" : "text-slate-950"}`}>
        {formattedValue === null
          ? "Unavailable"
          : `${formattedValue}${kind === "money" ? " units" : ""}`}
      </p>
      {formattedValue === null && (
        <p className="mt-1 text-xs text-slate-500">Not enough baseline data</p>
      )}
    </article>
  );
}

function ChartPanel({ title, description, children, empty, icon: Icon = Activity, tone = "bg-sage-50 text-sage-600" }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)] sm:p-6">
      <div className="flex items-start gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}>
          <Icon aria-hidden="true" size={19} />
        </span>
        <div>
          <h3 className="text-base font-semibold text-slate-950">{title}</h3>
          <p className="mt-1 text-sm leading-5 text-slate-500">{description}</p>
        </div>
      </div>
      {empty ? (
        <div className="mt-5 grid min-h-52 place-items-center rounded-xl bg-slate-50 px-5 text-center text-sm text-slate-500">
          No recorded data to display.
        </div>
      ) : (
        <div className="mt-5 h-64 min-w-0 w-full">
          {children}
        </div>
      )}
    </section>
  );
}

function ErrorNotice({ title, message, onRetry }) {
  return (
    <div className="rounded-2xl border border-danger-200 bg-danger-50 px-5 py-4" role="alert">
      <div className="flex items-start gap-3">
        <CircleAlert aria-hidden="true" className="mt-0.5 shrink-0 text-danger-600" size={19} />
        <div className="flex-1">
          <p className="text-sm font-semibold text-danger-900">{title}</p>
          <p className="mt-1 text-sm text-danger-800">{message}</p>
          <button
            className="mt-3 text-sm font-semibold text-danger-900 underline decoration-danger-300 underline-offset-4 hover:decoration-danger-700"
            onClick={onRetry}
            type="button"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

function DistributionChart({ data, valueLabel = "Count" }) {
  return (
    <ResponsiveContainer height="100%" width="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="count"
          nameKey="label"
          cx="50%"
          cy="46%"
          innerRadius={55}
          outerRadius={88}
          paddingAngle={2}
        >
          {data.map((entry, index) => (
            <Cell fill={COLORS[index % COLORS.length]} key={`${entry.label}-${index}`} />
          ))}
        </Pie>
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={CHART_LEGEND_STYLE} formatter={(value) => [value, valueLabel]} />
        <Legend wrapperStyle={CHART_LEGEND_STYLE} verticalAlign="bottom" height={40} />
      </PieChart>
    </ResponsiveContainer>
  );
}

function CountBarChart({ data, horizontal = false }) {
  return (
    <ResponsiveContainer height="100%" width="100%">
      <BarChart
        data={data}
        layout={horizontal ? "vertical" : "horizontal"}
        margin={{ top: 8, right: 12, bottom: 8, left: horizontal ? 14 : 0 }}
      >
        <CartesianGrid stroke="var(--theme-chart-grid)" vertical={!horizontal} />
        {horizontal ? (
          <>
            <XAxis allowDecimals={false} axisLine={false} tick={CHART_TICK_STYLE} tickLine={false} type="number" />
            <YAxis axisLine={false} dataKey="label" tick={CHART_TICK_STYLE} tickLine={false} type="category" width={95} />
          </>
        ) : (
          <>
            <XAxis axisLine={false} dataKey="label" interval={0} tick={CHART_TICK_STYLE} tickLine={false} />
            <YAxis allowDecimals={false} axisLine={false} tick={CHART_TICK_STYLE} tickLine={false} />
          </>
        )}
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={CHART_LEGEND_STYLE} formatter={(value) => [value, "Records"]} />
        <Bar dataKey="count" fill="var(--theme-chart-primary)" radius={horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function AmountBarChart({ data }) {
  return (
    <ResponsiveContainer height="100%" width="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 8, right: 12, bottom: 8, left: 12 }}>
        <CartesianGrid horizontal={false} stroke="var(--theme-chart-grid)" />
        <XAxis axisLine={false} tick={CHART_TICK_STYLE} tickLine={false} type="number" />
        <YAxis axisLine={false} dataKey="label" tick={CHART_TICK_STYLE} tickLine={false} type="category" width={105} />
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={CHART_LEGEND_STYLE} formatter={(value) => [`${MONEY_FORMATTER.format(Number(value))} units`, "Amount"]} />
        <Bar dataKey="amount" fill="var(--theme-chart-secondary)" radius={[0, 6, 6, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function ExpenseTrendChart({ data }) {
  return (
    <ResponsiveContainer height="100%" width="100%">
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
        <CartesianGrid stroke="var(--theme-chart-grid)" vertical={false} />
        <XAxis axisLine={false} dataKey="label" tick={CHART_TICK_STYLE} tickLine={false} />
        <YAxis axisLine={false} tick={CHART_TICK_STYLE} tickLine={false} />
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={CHART_LEGEND_STYLE} formatter={(value) => [`${MONEY_FORMATTER.format(Number(value))} units`, "Recorded expenses"]} />
        <Line
          activeDot={{ r: 5 }}
          dataKey="amount"
          dot={{ fill: "var(--theme-chart-primary)", r: 3 }}
          stroke="var(--theme-chart-primary)"
          strokeWidth={2.5}
          type="monotone"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function BudgetChart({ plannedBudget, actualCost }) {
  const data = [
    { label: "Planned budget", amount: Number(plannedBudget), fill: "var(--theme-chart-primary)" },
    ...(actualCost === null || actualCost === undefined
      ? []
      : [{ label: "Reported actual cost", amount: Number(actualCost), fill: "var(--theme-chart-secondary)" }]),
  ];

  return (
    <ChartPanel
      description="Reported actual cost is distinct from recorded expense totals."
      empty={data.length === 0}
      icon={Wallet}
      title="Budget overview"
      tone="bg-sage-50 text-sage-600"
    >
      <ResponsiveContainer height="100%" width="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 12, bottom: 8, left: 12 }}>
          <CartesianGrid horizontal={false} stroke="var(--theme-chart-grid)" />
          <XAxis axisLine={false} tick={CHART_TICK_STYLE} tickLine={false} type="number" />
          <YAxis axisLine={false} dataKey="label" tick={CHART_TICK_STYLE} tickLine={false} type="category" width={125} />
          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={CHART_LEGEND_STYLE} formatter={(value) => [`${MONEY_FORMATTER.format(Number(value))} units`, "Amount"]} />
          <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
            {data.map((entry) => <Cell fill={entry.fill} key={entry.label} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartPanel>
  );
}

function NotesPanel({ assumptions, limitations }) {
  return (
    <section className="rounded-2xl border border-sage-200 bg-sage-50/70 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <CircleHelp aria-hidden="true" className="mt-0.5 shrink-0 text-sage-700" size={19} />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-950">EVM assumptions & limitations</h2>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {[["Assumptions", assumptions], ["Limitations", limitations]].map(([heading, items]) => (
              <div key={heading}>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">{heading}</h3>
                {items.length > 0 ? (
                  <ul className="mt-2 space-y-2 text-sm leading-5 text-slate-700">
                    {items.map((item) => (
                      <li className="flex gap-2" key={item}>
                        <span aria-hidden="true">•</span><span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-slate-600">None returned.</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Analytics() {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");
  const [analyticsState, setAnalyticsState] = useState({
    projectId: "",
    requestKey: -1,
    data: null,
    error: "",
  });
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchProjects = useCallback(() => listProjects(), []);
  const updateProjects = useCallback((data) => {
    setProjects(data);
    setSelectedProjectId((current) => {
      if (data.some((project) => String(project.id) === current)) return current;
      return data.length ? String(data[0].id) : "";
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchProjects()
      .then((data) => {
        if (!cancelled) updateProjects(data);
      })
      .catch((error) => {
        if (!cancelled) setProjectsError(getErrorMessage(error, "Projects could not be loaded."));
      })
      .finally(() => {
        if (!cancelled) setProjectsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchProjects, updateProjects]);

  useEffect(() => {
    if (!selectedProjectId) return undefined;
    let cancelled = false;
    getProjectAnalytics(selectedProjectId)
      .then((data) => {
        if (!cancelled) {
          setAnalyticsState({
            projectId: selectedProjectId,
            requestKey: refreshKey,
            data,
            error: "",
          });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setAnalyticsState({
            projectId: selectedProjectId,
            requestKey: refreshKey,
            data: null,
            error: getErrorMessage(error, "Project analytics could not be loaded."),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedProjectId, refreshKey]);

  const isAnalyticsStateCurrent =
    analyticsState.projectId === selectedProjectId &&
    analyticsState.requestKey === refreshKey;
  const analyticsLoading = Boolean(selectedProjectId) && !isAnalyticsStateCurrent;
  const analyticsData = isAnalyticsStateCurrent ? analyticsState.data : null;
  const analyticsError = isAnalyticsStateCurrent ? analyticsState.error : "";
  const selectedProject = useMemo(
    () => projects.find((project) => String(project.id) === selectedProjectId),
    [projects, selectedProjectId],
  );

  const retryProjects = async () => {
    setProjectsLoading(true);
    setProjectsError("");
    try {
      updateProjects(await fetchProjects());
    } catch (error) {
      setProjectsError(getErrorMessage(error, "Projects could not be loaded."));
    } finally {
      setProjectsLoading(false);
    }
  };
  const retryAnalytics = () => setRefreshKey((current) => current + 1);

  const taskStatusData = useMemo(
    () => (analyticsData?.tasks.by_status ?? []).map((item) => ({
      label: item.value ?? "Unspecified status",
      count: item.count,
    })),
    [analyticsData],
  );
  const taskPriorityData = useMemo(
    () => (analyticsData?.tasks.by_priority ?? []).map((item) => ({
      label: item.value ?? "Unspecified priority",
      count: item.count,
    })),
    [analyticsData],
  );
  const monthlyExpenseData = useMemo(
    () => (analyticsData?.expenses.monthly_trends ?? []).map((item) => ({
      label: formatMonth(item.year, item.month),
      amount: Number(item.amount),
      recordCount: item.record_count,
    })),
    [analyticsData],
  );
  const expenseCategoryData = useMemo(
    () => (analyticsData?.expenses.by_category ?? []).map((item) => ({
      label: item.category ?? "Unspecified category",
      amount: Number(item.amount),
      recordCount: item.record_count,
    })),
    [analyticsData],
  );
  const riskStatusData = useMemo(
    () => (analyticsData?.risks.by_status ?? []).map((item) => ({
      label: item.value ?? "Unspecified status",
      count: item.count,
    })),
    [analyticsData],
  );
  const riskImpactData = useMemo(
    () => (analyticsData?.risks.by_impact ?? []).map((item) => ({
      label: item.value ?? "Unspecified impact",
      count: item.count,
    })),
    [analyticsData],
  );
  const riskProbabilityData = useMemo(
    () => (analyticsData?.risks.probability_distribution ?? []).map((item) => ({
      label: item.value === null ? "Unspecified probability" : String(item.value),
      count: item.count,
    })),
    [analyticsData],
  );

  const project = analyticsData?.project;
  const tasks = analyticsData?.tasks;
  const expenses = analyticsData?.expenses;
  const risks = analyticsData?.risks;
  const evm = analyticsData?.evm;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--theme-page)] text-slate-900">
      <main className="mx-auto max-w-7xl px-4 pb-14 pt-7 sm:px-6 sm:pt-10 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-sage-600">
              Portfolio insights
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Project Analytics
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
              A project-scoped view of delivery, spending, risks, and earned value.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="analytics-project">
              Project
            </label>
            <select
              className="w-full rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-sage-400 focus:ring-4 focus:ring-sage-100 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={projectsLoading || projects.length === 0}
              id="analytics-project"
              onChange={(event) => setSelectedProjectId(event.target.value)}
              value={selectedProjectId}
            >
              {projects.length === 0 ? (
                <option value="">No projects available</option>
              ) : (
                projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)
              )}
            </select>
          </div>
        </div>

        {projectsLoading ? (
          <div className="mt-8 grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)]">
            <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
              <LoaderCircle aria-hidden="true" className="animate-spin text-sage-600" size={19} />
              Loading projects...
            </div>
          </div>
        ) : projectsError ? (
          <div className="mt-8">
            <ErrorNotice message={projectsError} onRetry={retryProjects} title="We couldn’t load your projects" />
          </div>
        ) : projects.length === 0 ? (
          <div className="mt-8 grid min-h-64 place-items-center rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-10 text-center">
            <div className="max-w-md">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sage-50 text-sage-600">
                <Activity aria-hidden="true" size={22} />
              </span>
              <h2 className="mt-4 text-base font-semibold text-slate-950">No projects to analyze</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Create a project to see its task, expense, risk, and EVM analytics.
              </p>
            </div>
          </div>
        ) : selectedProject ? (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-4 py-3">
              <div>
                <p className="text-xs font-medium text-slate-500">Selected project</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">{selectedProject.name}</p>
              </div>
              <button
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                disabled={analyticsLoading}
                onClick={retryAnalytics}
                type="button"
              >
                <RefreshCw aria-hidden="true" className={analyticsLoading ? "animate-spin" : ""} size={15} />
                Refresh
              </button>
            </div>

            {analyticsLoading ? (
              <div className="mt-6 grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)]">
                <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
                  <LoaderCircle aria-hidden="true" className="animate-spin text-sage-600" size={19} />
                  Loading project analytics...
                </div>
              </div>
            ) : analyticsError ? (
              <div className="mt-6">
                <ErrorNotice message={analyticsError} onRetry={retryAnalytics} title="We couldn’t load analytics" />
              </div>
            ) : analyticsData && project && tasks && expenses && risks && evm ? (
              <>
                <section aria-label="Project overview" className="mt-6 rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)] sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3">
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sage-50 text-sage-600">
                        <Wallet aria-hidden="true" size={20} />
                      </span>
                      <div>
                        <h2 className="text-lg font-semibold text-slate-950">{project.name}</h2>
                        <p className="mt-1 text-sm text-slate-500">Project overview</p>
                      </div>
                    </div>
                    <span className="inline-flex w-fit rounded-full bg-sage-50 px-3 py-1 text-xs font-semibold capitalize text-sage-700 ring-1 ring-inset ring-sage-100">
                      {project.status ?? "Status unavailable"}
                    </span>
                  </div>
                  <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <OverviewMetric label="Planned budget" value={project.planned_budget} />
                    <OverviewMetric label="Reported actual cost" value={project.actual_cost} />
                    <OverviewMetric label="Budget utilization" kind="percent" value={project.budget_utilization_percentage} />
                    <div className="rounded-xl bg-slate-50 p-4">
                      <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <CalendarDays aria-hidden="true" size={14} /> Dates
                      </dt>
                      <dd className="mt-1.5 text-sm font-semibold leading-5 text-slate-900">
                        {formatDate(project.start_date)} – {formatDate(project.deadline)}
                      </dd>
                    </div>
                  </dl>
                </section>

                <section className="mt-8">
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-slate-950">Task analytics</h2>
                    <p className="mt-1 text-sm text-slate-500">Counts and completion are calculated from this project’s tasks.</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                    <StatCard icon={Activity} label="Total tasks" tone="bg-sage-50 text-sage-600" value={tasks.total_tasks} />
                    <StatCard icon={Activity} label="Completed" tone="bg-sage-50 text-sage-600" value={tasks.completed_tasks} />
                    <StatCard icon={Activity} label="In progress" tone="bg-sage-50 text-sage-600" value={tasks.in_progress_tasks} />
                    <StatCard icon={Activity} label="Pending" tone="bg-sage-50 text-sage-600" value={tasks.pending_tasks} />
                    <StatCard
                      icon={CircleAlert}
                      label="Overdue tasks"
                      tone="bg-warning-50 text-warning-600"
                      value={tasks.overdue_tasks}
                    />
                  </div>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <StatCard
                      helper={tasks.completion_percentage === null ? "No tasks to calculate a percentage" : undefined}
                      icon={Activity}
                      label="Completion"
                      tone="bg-sage-50 text-sage-600"
                      value={tasks.completion_percentage === null ? "Unavailable" : `${formatRatio(tasks.completion_percentage)}%`}
                    />
                    <ChartPanel
                      description="Share of tasks in each recorded status."
                      empty={taskStatusData.length === 0}
                      icon={Activity}
                      title="Task status distribution"
                    >
                      <DistributionChart data={taskStatusData} valueLabel="Tasks" />
                    </ChartPanel>
                    <ChartPanel
                      description="Task counts by recorded priority."
                      empty={taskPriorityData.length === 0}
                      icon={Activity}
                      title="Task priority distribution"
                    >
                      <CountBarChart data={taskPriorityData} />
                    </ChartPanel>
                  </div>
                </section>

                <section className="mt-8">
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-slate-950">Expense analytics</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Recorded expenses are separate from reported actual cost and are not added to it.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <StatCard
                      helper="Expense records only; not Project.actual_cost"
                      icon={CircleDollarSign}
                      label="Total recorded expenses"
                      tone="bg-sage-50 text-sage-600"
                      value={`${formatMoney(expenses.total_amount)} units`}
                    />
                    <StatCard
                      icon={CircleDollarSign}
                      label="Expense records"
                      tone="bg-sage-50 text-sage-600"
                      value={expenses.total_records}
                    />
                  </div>
                  <div className="mt-4 grid gap-4 xl:grid-cols-2">
                    <ChartPanel
                      description="Recorded expense amount grouped by calendar month."
                      empty={monthlyExpenseData.length === 0}
                      icon={CalendarDays}
                      title="Monthly expense trend"
                      tone="bg-sage-50 text-sage-600"
                    >
                      <ExpenseTrendChart data={monthlyExpenseData} />
                    </ChartPanel>
                    <ChartPanel
                      description="Recorded expense amount by category."
                      empty={expenseCategoryData.length === 0}
                      icon={CircleDollarSign}
                      title="Spending by category"
                      tone="bg-sage-50 text-sage-600"
                    >
                      <AmountBarChart data={expenseCategoryData} />
                    </ChartPanel>
                  </div>
                </section>

                <section className="mt-8">
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-slate-950">Risk analytics</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Distributions preserve stored labels and probabilities; no severity score is inferred.
                    </p>
                  </div>
                  <div className="mb-4 grid gap-4 sm:grid-cols-2">
                    <StatCard icon={ShieldAlert} label="Total risks" tone="bg-warning-50 text-warning-700" value={risks.total_risks} />
                    <StatCard
                      helper="Exact stored probability values; no bins or thresholds applied"
                      icon={CircleHelp}
                      label="Probability values"
                      tone="bg-sage-50 text-sage-600"
                      value={risks.probability_distribution.length}
                    />
                  </div>
                  <div className="grid gap-4 xl:grid-cols-3">
                    <ChartPanel
                      description="Risk counts by exact stored status."
                      empty={riskStatusData.length === 0}
                      icon={ShieldAlert}
                      title="Risk status distribution"
                      tone="bg-warning-50 text-warning-700"
                    >
                      <CountBarChart data={riskStatusData} horizontal />
                    </ChartPanel>
                    <ChartPanel
                      description="Risk counts by exact stored impact label."
                      empty={riskImpactData.length === 0}
                      icon={CircleAlert}
                      title="Impact distribution"
                      tone="bg-danger-50 text-danger-600"
                    >
                      <DistributionChart data={riskImpactData} valueLabel="Risks" />
                    </ChartPanel>
                    <ChartPanel
                      description="Exact probability values and their risk counts."
                      empty={riskProbabilityData.length === 0}
                      icon={Activity}
                      title="Probability distribution"
                    >
                      <CountBarChart data={riskProbabilityData} />
                    </ChartPanel>
                  </div>
                </section>

                <section className="mt-8">
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-slate-950">Earned Value Management</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Values come from the backend EVM calculation; nulls are shown as unavailable.
                    </p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {EVM_METRICS.map((metric) => (
                      <MetricCard
                        key={metric.key}
                        kind={metric.kind}
                        label={metric.label}
                        value={evm.metrics[metric.key]}
                      />
                    ))}
                  </div>
                  <div className="mt-4">
                    <BudgetChart
                      actualCost={project.actual_cost}
                      plannedBudget={project.planned_budget}
                    />
                  </div>
                  <div className="mt-4">
                    <NotesPanel
                      assumptions={evm.assumptions ?? []}
                      limitations={evm.limitations ?? []}
                    />
                  </div>
                </section>
              </>
            ) : (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-[var(--theme-surface)] p-6 text-sm text-slate-500">
                Analytics are not available for this project.
              </div>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
