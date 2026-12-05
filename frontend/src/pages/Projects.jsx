import { useCallback, useEffect, useMemo, useState } from "react";
import CheckCircle2 from "lucide-react/icons/circle-check";
import CircleAlert from "lucide-react/icons/circle-alert";
import Clock3 from "lucide-react/icons/clock-3";
import FolderKanban from "lucide-react/icons/folder-kanban";
import LoaderCircle from "lucide-react/icons/loader-circle";
import Plus from "lucide-react/icons/plus";
import Search from "lucide-react/icons/search";
import Wallet from "lucide-react/icons/wallet";
import {
  createProject,
  deleteProject,
  listProjects,
  updateProject,
} from "../api/projects";
import ProjectFormModal from "../components/ProjectFormModal";
import { getApiErrorMessage as getErrorMessage } from "../utils/apiErrors";

const STATUS_STYLES = {
  planning: "bg-slate-100 text-slate-700 ring-slate-200",
  active: "bg-sage-50 text-sage-700 ring-sage-100",
  on_hold: "bg-warning-50 text-warning-700 ring-warning-100",
  completed: "bg-success-50 text-success-700 ring-success-100",
  cancelled: "bg-danger-50 text-danger-700 ring-danger-100",
};

const STATUSES = ["all", "planning", "active", "on_hold", "completed", "cancelled"];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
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

function ProjectCard({ project, onEdit, onDelete, deleting }) {
  const budget = Number(project.planned_budget) || 0;
  const actual = Number(project.actual_cost) || 0;
  const utilization = budget > 0 ? (actual / budget) * 100 : 0;
  const barWidth = Math.min(Math.max(utilization, 0), 100);
  const progressTone =
    utilization > 100 ? "bg-danger-500" : utilization >= 80 ? "bg-warning-500" : "bg-[var(--theme-accent)]";

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sage-50 text-sage-600">
            <FolderKanban aria-hidden="true" size={20} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-slate-950" title={project.name}>
              {project.name}
            </h3>
            <span
              className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${STATUS_STYLES[project.status] ?? STATUS_STYLES.planning}`}
            >
              {project.status.replace("_", " ")}
            </span>
          </div>
        </div>
      </div>

      <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
        {project.description || "No description added yet."}
      </p>

      <div className="mt-5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-slate-500">Budget utilization</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {formatCurrency(actual)}
              <span className="font-normal text-slate-400"> / {formatCurrency(budget)}</span>
            </p>
          </div>
          <span className={`text-sm font-semibold ${utilization > 100 ? "text-danger-600" : "text-slate-700"}`}>
            {Math.round(utilization)}%
          </span>
        </div>
        <div
          aria-label={`Budget utilized ${Math.round(utilization)} percent`}
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={Math.min(Math.round(utilization), 100)}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
        >
          <div className={`h-full rounded-full transition-all ${progressTone}`} style={{ width: `${barWidth}%` }} />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-xs text-slate-500">Start date</p>
          <p className="mt-1 text-sm font-medium text-slate-800">{formatDate(project.start_date)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Deadline</p>
          <p className="mt-1 text-sm font-medium text-slate-800">{formatDate(project.deadline)}</p>
        </div>
      </div>

      <div className="mt-auto flex gap-2 pt-5">
        <button
          className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-sage-200 hover:bg-sage-50 hover:text-sage-700"
          onClick={() => onEdit(project)}
          type="button"
        >
          Edit project
        </button>
        <button
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-danger-600 transition hover:border-danger-200 hover:bg-danger-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={deleting}
          onClick={() => onDelete(project)}
          type="button"
        >
          {deleting ? "Deleting..." : "Delete"}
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
          <p className="text-sm font-semibold text-danger-900">We couldn’t load your projects</p>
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

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editingProject, setEditingProject] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadProjects = useCallback(() => listProjects(), []);

  useEffect(() => {
    let cancelled = false;
    loadProjects()
      .then((data) => {
        if (!cancelled) setProjects(data);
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
  }, [loadProjects]);

  const retryLoadProjects = async () => {
    setLoading(true);
    setLoadError("");
    try {
      setProjects(await loadProjects());
    } catch (error) {
      setLoadError(getErrorMessage(error, "Check your connection and try again."));
    } finally {
      setLoading(false);
    }
  };

  const statistics = useMemo(() => {
    return projects.reduce(
      (totals, project) => {
        totals.total += 1;
        if (project.status === "active") totals.active += 1;
        if (project.status === "completed") totals.completed += 1;
        totals.planned += Number(project.planned_budget) || 0;
        totals.actual += Number(project.actual_cost) || 0;
        return totals;
      },
      { total: 0, active: 0, completed: 0, planned: 0, actual: 0 },
    );
  }, [projects]);
  const statisticsUnavailable = loading || Boolean(loadError);

  const visibleProjects = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesName = project.name.toLowerCase().includes(normalizedQuery);
      const matchesStatus = statusFilter === "all" || project.status === statusFilter;
      return matchesName && matchesStatus;
    });
  }, [projects, query, statusFilter]);

  const closeForm = useCallback(() => {
    if (saving) return;
    setShowForm(false);
    setEditingProject(null);
    setActionError("");
  }, [saving]);

  const openCreateForm = () => {
    setEditingProject(null);
    setActionError("");
    setShowForm(true);
  };

  const openEditForm = (project) => {
    setEditingProject(project);
    setActionError("");
    setShowForm(true);
  };

  const handleSave = async (projectData) => {
    setSaving(true);
    setActionError("");
    try {
      if (editingProject) {
        const updated = await updateProject(editingProject.id, projectData);
        setProjects((current) =>
          current.map((project) => (project.id === updated.id ? updated : project)),
        );
      } else {
        const created = await createProject(projectData);
        setProjects((current) => [created, ...current]);
      }
      setShowForm(false);
      setEditingProject(null);
    } catch (error) {
      setActionError(getErrorMessage(error, "Your changes could not be saved. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (project) => {
    const confirmed = window.confirm(
      `Delete "${project.name}"? This action cannot be undone.`,
    );
    if (!confirmed) return;

    setDeletingId(project.id);
    setActionError("");
    try {
      await deleteProject(project.id);
      setProjects((current) => current.filter((item) => item.id !== project.id));
    } catch (error) {
      if (error.response?.status === 409) {
        setActionError(
          "This project has associated tasks, team members, expenses, or risks. Remove those records before deleting the project.",
        );
      } else {
        setActionError(getErrorMessage(error, "The project could not be deleted. Please try again."));
      }
    } finally {
      setDeletingId(null);
    }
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
              Projects
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Plan work, keep budgets visible, and track every project in one place.
            </p>
          </div>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-sage-600/20 transition hover:bg-[var(--theme-accent-button-hover)] focus:outline-none focus:ring-4 focus:ring-sage-200"
            onClick={openCreateForm}
            type="button"
          >
            <Plus aria-hidden="true" size={18} />
            Create project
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

        <section aria-label="Project statistics" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            icon={FolderKanban}
            label="Total projects"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : statistics.total}
          />
          <StatCard
            icon={Clock3}
            label="Active projects"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : statistics.active}
          />
          <StatCard
            icon={CheckCircle2}
            label="Completed"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : statistics.completed}
          />
          <StatCard
            icon={Wallet}
            label="Planned budget"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : formatCurrency(statistics.planned)}
          />
          <StatCard
            icon={CircleAlert}
            label="Actual expenditure"
            tone="bg-warning-50 text-warning-600"
            value={statisticsUnavailable ? "—" : formatCurrency(statistics.actual)}
          />
        </section>

        <section className="mt-9">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">All projects</h2>
              <p className="mt-1 text-sm text-slate-500">
                {loading ? "Loading your portfolio..." : `${visibleProjects.length} of ${projects.length} projects`}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative block sm:w-64">
                <Search
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={17}
                />
                <input
                  aria-label="Search projects by name"
                  className="w-full rounded-xl border border-slate-200 bg-[var(--theme-surface)] py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search projects"
                  type="search"
                  value={query}
                />
              </label>
              <select
                aria-label="Filter projects by status"
                className="rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3 py-2.5 text-sm capitalize text-slate-700 outline-none focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                onChange={(event) => setStatusFilter(event.target.value)}
                value={statusFilter}
              >
                {STATUSES.map((status) => (
                  <option className="capitalize" key={status} value={status}>
                    {status === "all" ? "All statuses" : status.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-5">
            {loading ? (
              <div className="grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)]">
                <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
                  <LoaderCircle aria-hidden="true" className="animate-spin text-sage-600" size={19} />
                  Loading projects...
                </div>
              </div>
            ) : loadError ? (
              <ErrorNotice message={loadError} onRetry={retryLoadProjects} />
            ) : projects.length === 0 ? (
              <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-10 text-center">
                <div className="max-w-sm">
                  <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sage-50 text-sage-600">
                    <FolderKanban aria-hidden="true" size={22} />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-950">Start with your first project</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Create a project to organize delivery dates, budgets, and progress.
                  </p>
                  <button
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--theme-accent-button-hover)]"
                    onClick={openCreateForm}
                    type="button"
                  >
                    <Plus aria-hidden="true" size={17} />
                    Create project
                  </button>
                </div>
              </div>
            ) : visibleProjects.length === 0 ? (
              <div className="grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)] px-6 py-10 text-center">
                <div>
                  <Search aria-hidden="true" className="mx-auto text-slate-400" size={23} />
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">No matching projects</h3>
                  <p className="mt-1 text-sm text-slate-500">Try another name or status filter.</p>
                  <button
                    className="mt-3 text-sm font-semibold text-sage-600 hover:text-[var(--theme-accent-deep)]"
                    onClick={() => {
                      setQuery("");
                      setStatusFilter("all");
                    }}
                    type="button"
                  >
                    Clear filters
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleProjects.map((project) => (
                  <ProjectCard
                    deleting={deletingId === project.id}
                    key={project.id}
                    onDelete={handleDelete}
                    onEdit={openEditForm}
                    project={project}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {showForm && (
        <ProjectFormModal
          onClose={closeForm}
          onSubmit={handleSave}
          project={editingProject}
          saveError={actionError}
          saving={saving}
        />
      )}
    </div>
  );
}
