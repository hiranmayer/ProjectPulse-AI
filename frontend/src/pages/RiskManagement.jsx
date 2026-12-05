import { useCallback, useEffect, useMemo, useState } from "react";
import CircleAlert from "lucide-react/icons/circle-alert";
import CircleCheck from "lucide-react/icons/circle-check";
import Eye from "lucide-react/icons/eye";
import FolderKanban from "lucide-react/icons/folder-kanban";
import LoaderCircle from "lucide-react/icons/loader-circle";
import Pencil from "lucide-react/icons/pencil";
import Plus from "lucide-react/icons/plus";
import Search from "lucide-react/icons/search";
import ShieldAlert from "lucide-react/icons/shield-alert";
import Trash2 from "lucide-react/icons/trash-2";
import {
  createRisk,
  deleteRisk,
  getRisk,
  listProjectRisks,
  updateRisk,
} from "../api/risks";
import { listProjects } from "../api/projects";
import RiskDetailsModal from "../components/RiskDetailsModal";
import RiskFormModal from "../components/RiskFormModal";
import { getApiErrorMessage as getErrorMessage } from "../utils/apiErrors";

const STATUS_STYLES = {
  open: "bg-warning-50 text-warning-700 ring-warning-100",
  mitigated: "bg-success-50 text-success-700 ring-success-100",
  closed: "bg-slate-100 text-slate-700 ring-slate-200",
};

function formatProbability(value) {
  if (value === null || value === undefined) return "Not set";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(Number(value));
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

function RiskCard({ risk, projectName, onView, onEdit, onDelete, deleting }) {
  const statusKey = (risk.status ?? "").trim().toLowerCase();
  const statusStyle = STATUS_STYLES[statusKey] ?? "bg-slate-100 text-slate-700 ring-slate-200";

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-warning-50 text-warning-700">
          <ShieldAlert aria-hidden="true" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <button
            className="line-clamp-2 text-left text-base font-semibold leading-6 text-slate-950 transition hover:text-sage-700"
            onClick={() => onView(risk.id)}
            type="button"
          >
            {risk.title}
          </button>
          <p className="mt-1 truncate text-sm text-slate-500">{projectName || "Project unavailable"}</p>
        </div>
      </div>

      <p className="mt-4 line-clamp-3 min-h-[3.75rem] text-sm leading-5 text-slate-500">
        {risk.description || "No description added."}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusStyle}`}>
          {risk.status || "Status not set"}
        </span>
        <span className="inline-flex rounded-full bg-sage-50 px-2.5 py-1 text-[11px] font-semibold text-sage-700 ring-1 ring-inset ring-sage-100">
          Impact: {risk.impact || "Not set"}
        </span>
      </div>

      <div className="mt-5 rounded-xl bg-slate-50 p-4">
        <p className="text-xs font-medium text-slate-500">Probability</p>
        <p className="mt-1 text-sm font-semibold text-slate-900">{formatProbability(risk.probability)}</p>
      </div>

      <div className="mt-4 min-h-14">
        <p className="text-xs font-medium text-slate-500">Mitigation plan</p>
        <p className="mt-1 line-clamp-2 text-sm leading-5 text-slate-600">
          {risk.mitigation_plan || "No mitigation plan added."}
        </p>
      </div>

      <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <button
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-sage-200 hover:bg-sage-50 hover:text-sage-700"
          onClick={() => onView(risk.id)}
          type="button"
        >
          <Eye aria-hidden="true" size={15} />
          View
        </button>
        <button
          aria-label={`Edit ${risk.title}`}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-sage-200 hover:bg-sage-50 hover:text-sage-700"
          onClick={() => onEdit(risk)}
          type="button"
        >
          <Pencil aria-hidden="true" size={15} />
        </button>
        <button
          aria-label={`Delete ${risk.title}`}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-danger-600 transition hover:border-danger-200 hover:bg-danger-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={deleting}
          onClick={() => onDelete(risk)}
          type="button"
        >
          {deleting ? <LoaderCircle aria-hidden="true" className="animate-spin" size={15} /> : <Trash2 aria-hidden="true" size={15} />}
        </button>
      </div>
    </article>
  );
}

function ErrorNotice({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-danger-200 bg-danger-50 px-5 py-4" role="alert">
      <div className="flex items-start gap-3">
        <CircleAlert aria-hidden="true" className="mt-0.5 shrink-0 text-danger-600" size={19} />
        <div className="flex-1">
          <p className="text-sm font-semibold text-danger-900">We couldn’t load your risks</p>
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

export default function RiskManagement() {
  const [projects, setProjects] = useState([]);
  const [risks, setRisks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [impactFilter, setImpactFilter] = useState("all");
  const [editingRisk, setEditingRisk] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [detailRisk, setDetailRisk] = useState(null);
  const [detailRiskId, setDetailRiskId] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const loadData = useCallback(async () => {
    const projectData = await listProjects();
    const riskLists = await Promise.all(
      projectData.map((project) => listProjectRisks(project.id)),
    );
    return { projects: projectData, risks: riskLists.flat() };
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadData()
      .then((data) => {
        if (!cancelled) {
          setProjects(data.projects);
          setRisks(data.risks);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setLoadError(getErrorMessage(error, "Check your connection and try again."));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const retryLoad = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await loadData();
      setProjects(data.projects);
      setRisks(data.risks);
    } catch (error) {
      setLoadError(getErrorMessage(error, "Check your connection and try again."));
    } finally {
      setLoading(false);
    }
  };

  const projectNames = useMemo(
    () => new Map(projects.map((project) => [String(project.id), project.name])),
    [projects],
  );

  const statistics = useMemo(() => {
    const open = risks.filter((risk) => risk.status?.trim().toLowerCase() === "open").length;
    const mitigated = risks.filter(
      (risk) => risk.status?.trim().toLowerCase() === "mitigated",
    ).length;
    return { total: risks.length, open, mitigated };
  }, [risks]);
  const statisticsUnavailable = loading || Boolean(loadError);

  const statuses = useMemo(
    () =>
      [...new Set(risks.map((risk) => risk.status?.trim()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [risks],
  );
  const impacts = useMemo(
    () =>
      [...new Set(risks.map((risk) => risk.impact?.trim()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [risks],
  );

  const visibleRisks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return risks.filter((risk) => {
      const matchesSearch =
        risk.title.toLowerCase().includes(normalizedQuery) ||
        (risk.description ?? "").toLowerCase().includes(normalizedQuery) ||
        (risk.mitigation_plan ?? "").toLowerCase().includes(normalizedQuery);
      const matchesProject =
        projectFilter === "all" || String(risk.project_id) === projectFilter;
      const matchesStatus = statusFilter === "all" || risk.status === statusFilter;
      const matchesImpact = impactFilter === "all" || risk.impact === impactFilter;
      return matchesSearch && matchesProject && matchesStatus && matchesImpact;
    });
  }, [risks, query, projectFilter, statusFilter, impactFilter]);

  const closeForm = useCallback(() => {
    if (saving) return;
    setShowForm(false);
    setEditingRisk(null);
    setSaveError("");
  }, [saving]);

  const openCreateForm = () => {
    setEditingRisk(null);
    setSaveError("");
    setShowForm(true);
  };

  const openEditForm = (risk) => {
    setEditingRisk(risk);
    setSaveError("");
    setShowForm(true);
  };

  const handleSave = async (riskData) => {
    setSaving(true);
    setSaveError("");
    try {
      const { project_id: projectId, ...riskFields } = riskData;
      if (editingRisk) {
        const updated = await updateRisk(editingRisk.id, {
          ...riskFields,
          project_id: projectId,
        });
        setRisks((current) =>
          current.map((risk) => (risk.id === updated.id ? updated : risk)),
        );
      } else {
        const created = await createRisk(projectId, riskFields);
        setRisks((current) => [created, ...current]);
      }
      setShowForm(false);
      setEditingRisk(null);
    } catch (error) {
      setSaveError(getErrorMessage(error, "Your changes could not be saved. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (risk) => {
    const confirmed = window.confirm(`Delete "${risk.title}"? This action cannot be undone.`);
    if (!confirmed) return;

    setDeletingId(risk.id);
    setActionError("");
    try {
      await deleteRisk(risk.id);
      setRisks((current) => current.filter((item) => item.id !== risk.id));
    } catch (error) {
      setActionError(getErrorMessage(error, "The risk could not be deleted. Please try again."));
    } finally {
      setDeletingId(null);
    }
  };

  const loadRiskDetails = async (riskId) => {
    setDetailRiskId(riskId);
    setDetailRisk(null);
    setDetailLoading(true);
    setDetailError("");
    try {
      setDetailRisk(await getRisk(riskId));
    } catch (error) {
      setDetailError(getErrorMessage(error, "Risk details could not be loaded."));
    } finally {
      setDetailLoading(false);
    }
  };

  const clearFilters = () => {
    setQuery("");
    setProjectFilter("all");
    setStatusFilter("all");
    setImpactFilter("all");
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--theme-page)] text-slate-900">
      <main className="mx-auto max-w-7xl px-4 pb-14 pt-7 sm:px-6 sm:pt-10 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-sage-600">Project oversight</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Risk Management
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Track project risks, impact, and mitigation plans in one place.
            </p>
          </div>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-sage-600/20 transition hover:bg-[var(--theme-accent-button-hover)] focus:outline-none focus:ring-4 focus:ring-sage-200 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={projects.length === 0 || loading || Boolean(loadError)}
            onClick={openCreateForm}
            type="button"
          >
            <Plus aria-hidden="true" size={18} />
            Add risk
          </button>
        </div>

        {actionError && (
          <div className="mt-6 rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
            <div className="flex items-start justify-between gap-3">
              <span>{actionError}</span>
              <button
                aria-label="Dismiss message"
                className="font-semibold text-danger-700 hover:text-danger-950"
                onClick={() => setActionError("")}
                type="button"
              >
                ×
              </button>
            </div>
          </div>
        )}

        <section aria-label="Risk statistics" className="mt-8 grid gap-4 sm:grid-cols-3">
          <StatCard
            icon={ShieldAlert}
            label="Total risks"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : statistics.total}
          />
          <StatCard
            icon={CircleAlert}
            label="Open risks"
            tone="bg-warning-50 text-warning-700"
            value={statisticsUnavailable ? "—" : statistics.open}
          />
          <StatCard
            icon={CircleCheck}
            label="Mitigated risks"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : statistics.mitigated}
          />
        </section>
        <p className="mt-3 text-xs text-slate-500">
          A high-priority total is not inferred because impact is stored as free-form text without a defined scale.
        </p>

        {loading ? (
          <div className="mt-8 grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)]">
            <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
              <LoaderCircle aria-hidden="true" className="animate-spin text-sage-600" size={19} />
              Loading risks...
            </div>
          </div>
        ) : loadError ? (
          <div className="mt-8">
            <ErrorNotice message={loadError} onRetry={retryLoad} />
          </div>
        ) : (
          <section className="mt-9">
            <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">Risk register</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {visibleRisks.length} of {risks.length} risks
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 xl:flex">
                <label className="relative block sm:col-span-2 xl:w-64">
                  <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                  <input
                    aria-label="Search risks"
                    className="w-full rounded-xl border border-slate-200 bg-[var(--theme-surface)] py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search risks"
                    type="search"
                    value={query}
                  />
                </label>
                <select
                  aria-label="Filter risks by project"
                  className="rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                  onChange={(event) => setProjectFilter(event.target.value)}
                  value={projectFilter}
                >
                  <option value="all">All projects</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter risks by status"
                  className="rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3 py-2.5 text-sm capitalize text-slate-700 outline-none focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                  onChange={(event) => setStatusFilter(event.target.value)}
                  value={statusFilter}
                >
                  <option value="all">All statuses</option>
                  {statuses.map((status) => (
                    <option className="capitalize" key={status} value={status}>{status}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter risks by impact"
                  className="rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                  onChange={(event) => setImpactFilter(event.target.value)}
                  value={impactFilter}
                >
                  <option value="all">All impacts</option>
                  {impacts.map((impact) => (
                    <option key={impact} value={impact}>{impact}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-5">
              {projects.length === 0 ? (
                <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-10 text-center">
                  <div className="max-w-sm">
                    <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sage-50 text-sage-600">
                      <FolderKanban aria-hidden="true" size={22} />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-slate-950">Create a project first</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      Risks are associated with projects. Add a project before creating a risk.
                    </p>
                  </div>
                </div>
              ) : risks.length === 0 ? (
                <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-10 text-center">
                  <div className="max-w-sm">
                    <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-warning-50 text-warning-700">
                      <ShieldAlert aria-hidden="true" size={22} />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-slate-950">No risks recorded</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      Add a risk to capture its probability, impact, and mitigation plan.
                    </p>
                    <button
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--theme-accent-button-hover)]"
                      onClick={openCreateForm}
                      type="button"
                    >
                      <Plus aria-hidden="true" size={17} />
                      Add risk
                    </button>
                  </div>
                </div>
              ) : visibleRisks.length === 0 ? (
                <div className="grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)] px-6 py-10 text-center">
                  <div>
                    <Search aria-hidden="true" className="mx-auto text-slate-400" size={23} />
                    <h3 className="mt-3 text-sm font-semibold text-slate-900">No matching risks</h3>
                    <p className="mt-1 text-sm text-slate-500">Try another search or filter.</p>
                    <button
                      className="mt-3 text-sm font-semibold text-sage-600 hover:text-sage-800"
                      onClick={clearFilters}
                      type="button"
                    >
                      Clear filters
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {visibleRisks.map((risk) => (
                    <RiskCard
                      deleting={deletingId === risk.id}
                      key={risk.id}
                      onDelete={handleDelete}
                      onEdit={openEditForm}
                      onView={loadRiskDetails}
                      projectName={projectNames.get(String(risk.project_id))}
                      risk={risk}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {showForm && (
        <RiskFormModal
          onClose={closeForm}
          onSubmit={handleSave}
          projects={projects}
          risk={editingRisk}
          saveError={saveError}
          saving={saving}
        />
      )}
      {detailRiskId !== null && (
        <RiskDetailsModal
          error={detailError}
          loading={detailLoading}
          onClose={() => {
            setDetailRiskId(null);
            setDetailRisk(null);
            setDetailError("");
          }}
          onRetry={() => loadRiskDetails(detailRiskId)}
          projectName={detailRisk ? projectNames.get(String(detailRisk.project_id)) : ""}
          risk={detailRisk}
        />
      )}
    </div>
  );
}
