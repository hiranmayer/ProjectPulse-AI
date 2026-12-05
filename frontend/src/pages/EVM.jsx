import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Activity from "lucide-react/icons/activity";
import CircleAlert from "lucide-react/icons/circle-alert";
import CircleHelp from "lucide-react/icons/circle-help";
import Info from "lucide-react/icons/info";
import LoaderCircle from "lucide-react/icons/loader-circle";
import RefreshCw from "lucide-react/icons/refresh-cw";
import Wallet from "lucide-react/icons/wallet";
import { getProjectEVM } from "../api/evm";
import { listProjects } from "../api/projects";
import { getApiErrorMessage as getErrorMessage } from "../utils/apiErrors";

const MONEY_FORMATTER = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const RATIO_FORMATTER = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 4,
});
const CHART_TOOLTIP_STYLE = {
  border: "1px solid var(--theme-border)",
  borderRadius: "12px",
  backgroundColor: "var(--theme-chart-tooltip)",
  color: "var(--theme-text-primary)",
  fontSize: "12px",
};
const CHART_TICK_STYLE = { fill: "var(--theme-chart-axis)", fontSize: 11 };

const VALUE_METRICS = [
  {
    key: "bac",
    label: "Budget at Completion (BAC)",
    description: "Planned project budget.",
    icon: Wallet,
    tone: "bg-sage-50 text-sage-600",
    kind: "money",
  },
  {
    key: "ac",
    label: "Actual Cost (AC)",
    description: "Project-reported actual cost.",
    icon: Wallet,
    tone: "bg-sage-50 text-sage-600",
    kind: "money",
  },
  {
    key: "pv",
    label: "Planned Value (PV)",
    description: "Budgeted value of work planned by this point.",
    icon: Activity,
    tone: "bg-sage-50 text-sage-600",
    kind: "money",
  },
  {
    key: "ev",
    label: "Earned Value (EV)",
    description: "Budgeted value of work actually completed.",
    icon: Activity,
    tone: "bg-sage-50 text-sage-600",
    kind: "money",
  },
];

const VARIANCE_METRICS = [
  {
    key: "cv",
    label: "Cost Variance (CV)",
    description: "EV − AC; positive is favorable.",
    kind: "money",
  },
  {
    key: "sv",
    label: "Schedule Variance (SV)",
    description: "EV − PV; positive is ahead of plan.",
    kind: "money",
  },
  {
    key: "eac",
    label: "Estimate at Completion (EAC)",
    description: "Forecast total cost using BAC ÷ CPI.",
    kind: "money",
  },
  {
    key: "etc",
    label: "Estimate to Complete (ETC)",
    description: "Forecast cost remaining: EAC − AC.",
    kind: "money",
  },
  {
    key: "vac",
    label: "Variance at Completion (VAC)",
    description: "Forecast variance: BAC − EAC.",
    kind: "money",
  },
];

const PERFORMANCE_METRICS = [
  {
    key: "cpi",
    label: "Cost Performance Index (CPI)",
    description: "EV ÷ AC. A value of 1.00 is on budget.",
  },
  {
    key: "spi",
    label: "Schedule Performance Index (SPI)",
    description: "EV ÷ PV. A value of 1.00 is on schedule.",
  },
];

function formatMetric(value, kind) {
  if (value === null || value === undefined) return null;
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return null;
  return kind === "ratio"
    ? RATIO_FORMATTER.format(numericValue)
    : MONEY_FORMATTER.format(numericValue);
}

function MetricCard({ label, value, description, kind = "money", icon: Icon, tone }) {
  const formattedValue = formatMetric(value, kind);
  const isUnavailable = formattedValue === null;

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium leading-5 text-slate-500">{label}</p>
        {Icon && (
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tone}`}>
            <Icon aria-hidden="true" size={17} />
          </span>
        )}
      </div>
      {isUnavailable ? (
        <p className="mt-4 text-sm font-semibold text-slate-500">Not enough baseline data</p>
      ) : (
        <p className="mt-4 break-words text-2xl font-semibold tracking-tight text-slate-950">
          {formattedValue}
          {kind === "money" && <span className="ml-1.5 text-xs font-medium text-slate-400">units</span>}
        </p>
      )}
      <p className="mt-2 min-h-10 text-xs leading-5 text-slate-500">
        {isUnavailable
          ? "This metric is unavailable from the current project baseline."
          : description}
      </p>
    </article>
  );
}

function PerformanceCard({ label, value, description }) {
  const formattedValue = formatMetric(value, "ratio");
  const isUnavailable = formattedValue === null;
  const isOnTrack = !isUnavailable && Number(value) >= 1;

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
        </div>
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${isUnavailable ? "bg-slate-100 text-slate-500" : isOnTrack ? "bg-success-50 text-success-600" : "bg-warning-50 text-warning-600"}`}>
          {isUnavailable
            ? <CircleHelp aria-hidden="true" size={18} />
            : <Activity aria-hidden="true" size={18} />}
        </span>
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-2">
        <p className={isUnavailable ? "text-sm font-semibold text-slate-500" : "text-3xl font-semibold tracking-tight text-slate-950"}>
          {isUnavailable ? "Not enough baseline data" : formattedValue}
        </p>
        {!isUnavailable && (
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isOnTrack ? "bg-success-50 text-success-700" : "bg-warning-50 text-warning-700"}`}>
            {isOnTrack ? "At or above 1.00" : "Below 1.00"}
          </span>
        )}
      </div>
      {isUnavailable && (
        <p className="mt-2 text-xs text-slate-500">
          The required PV and EV baseline values are not available.
        </p>
      )}
    </article>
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

function BudgetChart({ metrics }) {
  const hasData =
    metrics?.bac !== null &&
    metrics?.bac !== undefined &&
    metrics?.ac !== null &&
    metrics?.ac !== undefined;

  const data = hasData
    ? [
        { label: "BAC · planned budget", amount: Number(metrics.bac), color: "var(--theme-chart-primary)" },
        { label: "AC · actual cost", amount: Number(metrics.ac), color: "var(--theme-chart-secondary)" },
      ]
    : [];

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)] sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sage-50 text-sage-600">
          <Wallet aria-hidden="true" size={19} />
        </span>
        <div>
          <h2 className="text-base font-semibold text-slate-950">Budget vs actual cost</h2>
          <p className="mt-1 text-sm leading-5 text-slate-500">
            Compares BAC with project-reported AC in the project’s monetary units.
          </p>
        </div>
      </div>
      {data.length === 0 ? (
        <div className="mt-5 grid min-h-48 place-items-center rounded-xl bg-slate-50 px-5 text-center text-sm text-slate-500">
          Not enough data to plot both budget and actual cost.
        </div>
      ) : (
        <div aria-label="Budget at completion and actual cost comparison" className="mt-5 h-56 w-full" role="img">
          <ResponsiveContainer height="100%" width="100%">
            <BarChart
              accessibilityLayer
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 12, bottom: 4, left: 8 }}
            >
              <CartesianGrid horizontal={false} stroke="var(--theme-chart-grid)" />
              <XAxis
                axisLine={false}
                tick={CHART_TICK_STYLE}
                tickLine={false}
                type="number"
              />
              <YAxis
                axisLine={false}
                dataKey="label"
                tick={CHART_TICK_STYLE}
                tickLine={false}
                type="category"
                width={145}
              />
              <Tooltip
                contentStyle={CHART_TOOLTIP_STYLE}
                labelStyle={{ color: "var(--theme-text-primary)" }}
                formatter={(value) => [`${MONEY_FORMATTER.format(Number(value))} units`, "Amount"]}
              />
              <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
                {data.map((entry) => (
                  <Cell fill={entry.color} key={entry.label} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="mt-2 text-xs text-slate-500">
        Recorded expenses are not added to AC; they may overlap with project.actual_cost.
      </p>
    </section>
  );
}

function CalculationNotes({ assumptions, limitations }) {
  return (
    <section className="rounded-2xl border border-sage-200 bg-sage-50/70 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <Info aria-hidden="true" className="mt-0.5 shrink-0 text-sage-700" size={19} />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-950">Calculation assumptions & limitations</h2>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Assumptions</h3>
              {assumptions.length > 0 ? (
                <ul className="mt-2 space-y-2 text-sm leading-5 text-slate-700">
                  {assumptions.map((item) => <li className="flex gap-2" key={item}><span aria-hidden="true">•</span><span>{item}</span></li>)}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-600">No assumptions were returned.</p>
              )}
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Limitations</h3>
              {limitations.length > 0 ? (
                <ul className="mt-2 space-y-2 text-sm leading-5 text-slate-700">
                  {limitations.map((item) => <li className="flex gap-2" key={item}><span aria-hidden="true">•</span><span>{item}</span></li>)}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-600">No limitations were returned.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function EVM() {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");
  const [evmState, setEvmState] = useState({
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
        if (!cancelled) {
          setProjectsError(getErrorMessage(error, "Projects could not be loaded."));
        }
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
    getProjectEVM(selectedProjectId)
      .then((data) => {
        if (!cancelled) {
          setEvmState({
            projectId: selectedProjectId,
            requestKey: refreshKey,
            data,
            error: "",
          });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setEvmState({
            projectId: selectedProjectId,
            requestKey: refreshKey,
            data: null,
            error: getErrorMessage(error, "EVM metrics could not be loaded."),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedProjectId, refreshKey]);

  const isEvmStateCurrent =
    evmState.projectId === selectedProjectId &&
    evmState.requestKey === refreshKey;
  const evmLoading = Boolean(selectedProjectId) && !isEvmStateCurrent;
  const evmData = isEvmStateCurrent ? evmState.data : null;
  const evmError = isEvmStateCurrent ? evmState.error : "";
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

  const retryEVM = () => setRefreshKey((current) => current + 1);
  const metrics = evmData?.metrics;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--theme-page)] text-slate-900">
      <main className="mx-auto max-w-7xl px-4 pb-14 pt-7 sm:px-6 sm:pt-10 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-sage-600">
              Project performance
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Earned Value Management
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
              Review project budget and performance metrics without filling gaps in unavailable baseline data.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="evm-project">
              Project
            </label>
            <select
              className="w-full rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-sage-400 focus:ring-4 focus:ring-sage-100 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={projectsLoading || projects.length === 0}
              id="evm-project"
              onChange={(event) => setSelectedProjectId(event.target.value)}
              value={selectedProjectId}
            >
              {projects.length === 0 ? (
                <option value="">No projects available</option>
              ) : (
                projects.map((project) => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))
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
            <ErrorNotice
              message={projectsError}
              onRetry={retryProjects}
              title="We couldn’t load your projects"
            />
          </div>
        ) : projects.length === 0 ? (
          <div className="mt-8 grid min-h-64 place-items-center rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-10 text-center">
            <div className="max-w-md">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sage-50 text-sage-600">
                <Wallet aria-hidden="true" size={22} />
              </span>
              <h2 className="mt-4 text-base font-semibold text-slate-950">No projects to analyze</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Create a project to view its budget and EVM metrics.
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
                disabled={evmLoading}
                onClick={retryEVM}
                type="button"
              >
                <RefreshCw aria-hidden="true" className={evmLoading ? "animate-spin" : ""} size={15} />
                Refresh
              </button>
            </div>

            {evmLoading ? (
              <div className="mt-6 grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)]">
                <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
                  <LoaderCircle aria-hidden="true" className="animate-spin text-sage-600" size={19} />
                  Loading EVM metrics...
                </div>
              </div>
            ) : evmError ? (
              <div className="mt-6">
                <ErrorNotice
                  message={evmError}
                  onRetry={retryEVM}
                  title="We couldn’t load EVM metrics"
                />
              </div>
            ) : evmData ? (
              <>
                <section aria-label="EVM performance indicators" className="mt-6 grid gap-4 lg:grid-cols-2">
                  {PERFORMANCE_METRICS.map((metric) => (
                    <PerformanceCard
                      description={metric.description}
                      key={metric.key}
                      label={metric.label}
                      value={metrics?.[metric.key]}
                    />
                  ))}
                </section>

                <section className="mt-8">
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-slate-950">Project value metrics</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Monetary values are shown in project units; no currency code is defined in the data model.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {VALUE_METRICS.map((metric) => (
                      <MetricCard
                        description={metric.description}
                        icon={metric.icon}
                        key={metric.key}
                        label={metric.label}
                        tone={metric.tone}
                        value={metrics?.[metric.key]}
                      />
                    ))}
                  </div>
                </section>

                <section className="mt-8">
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-slate-950">Variances & forecasts</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Calculations are shown only when their required baseline inputs are available.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {VARIANCE_METRICS.map((metric) => (
                      <MetricCard
                        description={metric.description}
                        key={metric.key}
                        label={metric.label}
                        value={metrics?.[metric.key]}
                      />
                    ))}
                  </div>
                </section>

                <div className="mt-8 grid gap-4 xl:grid-cols-2">
                  <BudgetChart metrics={metrics} />
                  <section className="rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)] sm:p-6">
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-warning-50 text-warning-700">
                        <CircleHelp aria-hidden="true" size={19} />
                      </span>
                      <div>
                        <h2 className="text-base font-semibold text-slate-950">Baseline coverage</h2>
                        <p className="mt-1 text-sm leading-5 text-slate-500">
                          PV and EV are not inferred from task completion or dates.
                        </p>
                      </div>
                    </div>
                    <div className="mt-5 space-y-3">
                      {[
                        ["PV", metrics?.pv],
                        ["EV", metrics?.ev],
                      ].map(([label, value]) => (
                        <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3" key={label}>
                          <span className="text-sm font-medium text-slate-700">{label}</span>
                          <span className={`text-sm font-semibold ${value == null ? "text-slate-500" : "text-slate-900"}`}>
                            {value == null ? "Not enough baseline data" : formatMetric(value, "money")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="mt-8">
                  <CalculationNotes
                    assumptions={evmData.assumptions ?? []}
                    limitations={evmData.limitations ?? []}
                  />
                </div>
              </>
            ) : null}
          </>
        ) : null}
      </main>
    </div>
  );
}
