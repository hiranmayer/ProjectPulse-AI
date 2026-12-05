import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import BriefcaseBusiness from "lucide-react/icons/briefcase-business";
import CalendarClock from "lucide-react/icons/calendar-clock";
import CheckCircle2 from "lucide-react/icons/circle-check";
import CircleAlert from "lucide-react/icons/circle-alert";
import Clock3 from "lucide-react/icons/clock-3";
import ListTodo from "lucide-react/icons/list-todo";
import LoaderCircle from "lucide-react/icons/loader-circle";
import Pencil from "lucide-react/icons/pencil";
import Plus from "lucide-react/icons/plus";
import Search from "lucide-react/icons/search";
import Trash2 from "lucide-react/icons/trash-2";
import Eye from "lucide-react/icons/eye";
import { createTask, deleteTask, getTask, listProjectTasks, replaceTask } from "../api/tasks";
import { listProjects } from "../api/projects";
import TaskDetailsModal from "../components/TaskDetailsModal";
import TaskFormModal from "../components/TaskFormModal";
import { getApiErrorMessage as getErrorMessage } from "../utils/apiErrors";

const STATUSES = ["all", "pending", "in_progress", "completed", "blocked", "cancelled"];
const PRIORITIES = ["all", "low", "medium", "high", "urgent"];
const EMPTY_TASKS = [];

const STATUS_STYLES = {
  pending: "bg-slate-100 text-slate-700 ring-slate-200",
  in_progress: "bg-sage-50 text-sage-700 ring-sage-100",
  completed: "bg-success-50 text-success-700 ring-success-100",
  blocked: "bg-warning-50 text-warning-700 ring-warning-100",
  cancelled: "bg-danger-50 text-danger-700 ring-danger-100",
};

const PRIORITY_STYLES = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-sage-50 text-sage-700",
  high: "bg-warning-50 text-warning-700",
  urgent: "bg-danger-50 text-danger-700",
};

function formatDate(value) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function getTodayDate() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function isTaskOverdue(task) {
  return Boolean(
    task.due_date &&
      task.due_date < getTodayDate() &&
      task.status !== "completed" &&
      task.status !== "cancelled",
  );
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

function TaskCard({ task, projectName, onView, onEdit, onDelete, deleting }) {
  const overdue = isTaskOverdue(task);
  const estimated = Number(task.estimated_hours) || 0;
  const actual = Number(task.actual_hours) || 0;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <button
            className="text-left text-base font-semibold leading-6 text-slate-950 transition hover:text-sage-700"
            onClick={() => onView(task.id)}
            type="button"
          >
            {task.title}
          </button>
          <p className="mt-1 truncate text-sm text-slate-500">{projectName || "Project unavailable"}</p>
        </div>
        {overdue && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-danger-50 px-2.5 py-1 text-[11px] font-semibold text-danger-700 ring-1 ring-inset ring-danger-100">
            <CircleAlert aria-hidden="true" size={13} />
            Overdue
          </span>
        )}
      </div>

      <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
        {task.description || "No description added yet."}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${STATUS_STYLES[task.status] ?? STATUS_STYLES.pending}`}>
          {(task.status ?? "not set").replace("_", " ")}
        </span>
        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${PRIORITY_STYLES[task.priority] ?? "bg-slate-100 text-slate-600"}`}>
          {task.priority ?? "Not set"} priority
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Estimated</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{estimated} h</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Actual</p>
          <p className={`mt-1 text-sm font-semibold ${actual > estimated ? "text-danger-600" : "text-slate-900"}`}>
            {actual} h
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-xs text-slate-500">Start date</p>
          <p className="mt-1 text-sm font-medium text-slate-800">{formatDate(task.start_date)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Due date</p>
          <p className={`mt-1 text-sm font-medium ${overdue ? "text-danger-700" : "text-slate-800"}`}>
            {formatDate(task.due_date)}
          </p>
        </div>
      </div>

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <button
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-sage-200 hover:bg-sage-50 hover:text-sage-700"
          onClick={() => onView(task.id)}
          type="button"
        >
          <Eye aria-hidden="true" size={15} />
          View
        </button>
        <button
          aria-label={`Edit ${task.title}`}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-sage-200 hover:bg-sage-50 hover:text-sage-700"
          onClick={() => onEdit(task)}
          type="button"
        >
          <Pencil aria-hidden="true" size={15} />
        </button>
        <button
          aria-label={`Delete ${task.title}`}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-danger-600 transition hover:border-danger-200 hover:bg-danger-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={deleting}
          onClick={() => onDelete(task)}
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
          <p className="text-sm font-semibold text-danger-900">We couldn’t load your tasks</p>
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

export default function Tasks() {
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");
  const [taskResult, setTaskResult] = useState({ key: null, tasks: [], error: "" });
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [projectFilter, setProjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [editingTask, setEditingTask] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [detailTask, setDetailTask] = useState(null);
  const [detailTaskId, setDetailTaskId] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const taskRequestKey = `${projectFilter}:${refreshVersion}:${projects.map((project) => project.id).join(",")}`;
  const taskResultIsCurrent = taskResult.key === taskRequestKey && projects.length > 0;
  const tasks = taskResultIsCurrent ? taskResult.tasks : EMPTY_TASKS;
  const tasksError = taskResultIsCurrent ? taskResult.error : "";
  const tasksLoading = !projectsLoading && projects.length > 0 && !taskResultIsCurrent;

  const loadProjects = useCallback(async () => {
    setProjectsLoading(true);
    setProjectsError("");
    try {
      setProjects(await listProjects());
    } catch (error) {
      setProjectsError(getErrorMessage(error, "Check your connection and try again."));
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    listProjects()
      .then((data) => {
        if (!cancelled) setProjects(data);
      })
      .catch((error) => {
        if (!cancelled) {
          setProjectsError(getErrorMessage(error, "Check your connection and try again."));
        }
      })
      .finally(() => {
        if (!cancelled) setProjectsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (projectsLoading || projects.length === 0) return undefined;
    let cancelled = false;

    const selectedProjects =
      projectFilter === "all"
        ? projects
        : projects.filter((project) => String(project.id) === projectFilter);

    Promise.all(selectedProjects.map((project) => listProjectTasks(project.id)))
      .then((taskLists) => {
        if (!cancelled) {
          setTaskResult({ key: taskRequestKey, tasks: taskLists.flat(), error: "" });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setTaskResult({
            key: taskRequestKey,
            tasks: [],
            error: getErrorMessage(error, "Check your connection and try again."),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [projects, projectsLoading, projectFilter, refreshVersion, taskRequestKey]);

  const projectNames = useMemo(
    () => new Map(projects.map((project) => [String(project.id), project.name])),
    [projects],
  );

  const statistics = useMemo(() => {
    return tasks.reduce(
      (totals, task) => {
        totals.total += 1;
        if (task.status === "pending") totals.todo += 1;
        if (task.status === "in_progress") totals.inProgress += 1;
        if (task.status === "completed") totals.completed += 1;
        if (isTaskOverdue(task)) totals.overdue += 1;
        return totals;
      },
      { total: 0, todo: 0, inProgress: 0, completed: 0, overdue: 0 },
    );
  }, [tasks]);
  const statisticsUnavailable =
    projectsLoading || tasksLoading || Boolean(projectsError || tasksError);

  const visibleTasks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesText =
        task.title.toLowerCase().includes(normalizedQuery) ||
        (task.description ?? "").toLowerCase().includes(normalizedQuery);
      const matchesStatus = statusFilter === "all" || task.status === statusFilter;
      const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
      const matchesProject =
        projectFilter === "all" || String(task.project_id) === projectFilter;
      return matchesText && matchesStatus && matchesPriority && matchesProject;
    });
  }, [tasks, query, statusFilter, priorityFilter, projectFilter]);

  const closeForm = useCallback(() => {
    if (saving) return;
    setShowForm(false);
    setEditingTask(null);
    setSaveError("");
  }, [saving]);

  const openCreateForm = () => {
    setEditingTask(null);
    setSaveError("");
    setShowForm(true);
  };

  const openEditForm = (task) => {
    setEditingTask(task);
    setSaveError("");
    setShowForm(true);
  };

  const handleSave = async (taskData) => {
    setSaving(true);
    setSaveError("");
    try {
      const { project_id: projectId, ...taskFields } = taskData;
      if (editingTask) {
        await replaceTask(editingTask.id, { ...taskFields, project_id: projectId });
      } else {
        await createTask(projectId, taskFields);
      }
      setShowForm(false);
      setEditingTask(null);
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      setSaveError(getErrorMessage(error, "Your changes could not be saved. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (task) => {
    const confirmed = window.confirm(`Delete "${task.title}"? This action cannot be undone.`);
    if (!confirmed) return;

    setDeletingId(task.id);
    setActionError("");
    try {
      await deleteTask(task.id);
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      setActionError(getErrorMessage(error, "The task could not be deleted. Please try again."));
    } finally {
      setDeletingId(null);
    }
  };

  const loadTaskDetails = async (taskId) => {
    setDetailTaskId(taskId);
    setDetailTask(null);
    setDetailLoading(true);
    setDetailError("");
    try {
      setDetailTask(await getTask(taskId));
    } catch (error) {
      setDetailError(getErrorMessage(error, "Task details could not be loaded."));
    } finally {
      setDetailLoading(false);
    }
  };

  const retryTasks = () => setRefreshVersion((version) => version + 1);
  const clearFilters = () => {
    setQuery("");
    setProjectFilter("all");
    setStatusFilter("all");
    setPriorityFilter("all");
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--theme-page)] text-slate-900">
      <main className="mx-auto max-w-7xl px-4 pb-14 pt-7 sm:px-6 sm:pt-10 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-sage-600">
              Delivery overview
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Tasks
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Keep work, effort, and due dates visible across your projects.
            </p>
          </div>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-sage-600/20 transition hover:bg-[var(--theme-accent-button-hover)] focus:outline-none focus:ring-4 focus:ring-sage-200 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={projects.length === 0 || projectsLoading}
            onClick={openCreateForm}
            type="button"
          >
            <Plus aria-hidden="true" size={18} />
            Create task
          </button>
        </div>

        {projectsError && (
          <div className="mt-6">
            <ErrorNotice message={projectsError} onRetry={loadProjects} />
          </div>
        )}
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

        <section aria-label="Task statistics" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard icon={ListTodo} label="Total tasks" tone="bg-sage-50 text-sage-600" value={statisticsUnavailable ? "—" : statistics.total} />
          <StatCard icon={Clock3} label="To-do" tone="bg-slate-100 text-slate-600" value={statisticsUnavailable ? "—" : statistics.todo} />
          <StatCard icon={CalendarClock} label="In progress" tone="bg-sage-50 text-sage-600" value={statisticsUnavailable ? "—" : statistics.inProgress} />
          <StatCard icon={CheckCircle2} label="Completed" tone="bg-sage-50 text-sage-600" value={statisticsUnavailable ? "—" : statistics.completed} />
          <StatCard icon={CircleAlert} label="Overdue" tone="bg-danger-50 text-danger-600" value={statisticsUnavailable ? "—" : statistics.overdue} />
        </section>

        <section className="mt-9">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Task list</h2>
              <p className="mt-1 text-sm text-slate-500">
                {tasksLoading || projectsLoading
                  ? "Loading your tasks..."
                  : `${visibleTasks.length} of ${tasks.length} tasks`}
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:flex">
              <label className="relative block sm:col-span-2 xl:w-56">
                <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                <input
                  aria-label="Search tasks"
                  className="w-full rounded-xl border border-slate-200 bg-[var(--theme-surface)] py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search tasks"
                  type="search"
                  value={query}
                />
              </label>
              <select
                aria-label="Filter tasks by project"
                className="rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                onChange={(event) => {
                  setProjectFilter(event.target.value);
                  setRefreshVersion((version) => version + 1);
                }}
                value={projectFilter}
              >
                <option value="all">All projects</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
              <select
                aria-label="Filter tasks by status"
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
              <select
                aria-label="Filter tasks by priority"
                className="rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3 py-2.5 text-sm capitalize text-slate-700 outline-none focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                onChange={(event) => setPriorityFilter(event.target.value)}
                value={priorityFilter}
              >
                {PRIORITIES.map((priority) => (
                  <option className="capitalize" key={priority} value={priority}>
                    {priority === "all" ? "All priorities" : priority}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-5">
            {projectsLoading || tasksLoading ? (
              <div className="grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)]">
                <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
                  <LoaderCircle aria-hidden="true" className="animate-spin text-sage-600" size={19} />
                  Loading tasks...
                </div>
              </div>
            ) : projectsError ? null : tasksError ? (
              <ErrorNotice message={tasksError} onRetry={retryTasks} />
            ) : projects.length === 0 ? (
              <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-10 text-center">
                <div className="max-w-sm">
                  <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sage-50 text-sage-600">
                    <BriefcaseBusiness aria-hidden="true" size={22} />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-950">Create a project first</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Tasks belong to a project. Add a project before creating your first task.
                  </p>
                  <Link className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--theme-accent-button-hover)]" to="/projects">
                    View projects
                  </Link>
                </div>
              </div>
            ) : tasks.length === 0 ? (
              <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-10 text-center">
                <div className="max-w-sm">
                  <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sage-50 text-sage-600">
                    <ListTodo aria-hidden="true" size={22} />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-950">No tasks yet</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Create a task to track work, priority, and effort for your projects.
                  </p>
                  <button
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--theme-accent-button-hover)]"
                    onClick={openCreateForm}
                    type="button"
                  >
                    <Plus aria-hidden="true" size={17} />
                    Create task
                  </button>
                </div>
              </div>
            ) : visibleTasks.length === 0 ? (
              <div className="grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)] px-6 py-10 text-center">
                <div>
                  <Search aria-hidden="true" className="mx-auto text-slate-400" size={23} />
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">No matching tasks</h3>
                  <p className="mt-1 text-sm text-slate-500">Try another search or filter.</p>
                  <button
                    className="mt-3 text-sm font-semibold text-sage-600 hover:text-[var(--theme-accent-deep)]"
                    onClick={clearFilters}
                    type="button"
                  >
                    Clear filters
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleTasks.map((task) => (
                  <TaskCard
                    deleting={deletingId === task.id}
                    key={task.id}
                    onDelete={handleDelete}
                    onEdit={openEditForm}
                    onView={loadTaskDetails}
                    projectName={projectNames.get(String(task.project_id))}
                    task={task}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {showForm && (
        <TaskFormModal
          onClose={closeForm}
          onSubmit={handleSave}
          projects={projects}
          saveError={saveError}
          saving={saving}
          task={editingTask}
        />
      )}
      {detailTaskId !== null && (
        <TaskDetailsModal
          error={detailError}
          loading={detailLoading}
          onClose={() => {
            setDetailTaskId(null);
            setDetailTask(null);
            setDetailError("");
          }}
          onRetry={() => loadTaskDetails(detailTaskId)}
          projectName={detailTask ? projectNames.get(String(detailTask.project_id)) : ""}
          task={detailTask}
        />
      )}
    </div>
  );
}
