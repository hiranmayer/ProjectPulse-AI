import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import BriefcaseBusiness from "lucide-react/icons/briefcase-business";
import CalendarDays from "lucide-react/icons/calendar-days";
import CheckCircle2 from "lucide-react/icons/circle-check";
import CircleAlert from "lucide-react/icons/circle-alert";
import CircleDollarSign from "lucide-react/icons/circle-dollar-sign";
import Eye from "lucide-react/icons/eye";
import LoaderCircle from "lucide-react/icons/loader-circle";
import Pencil from "lucide-react/icons/pencil";
import Plus from "lucide-react/icons/plus";
import Search from "lucide-react/icons/search";
import Trash2 from "lucide-react/icons/trash-2";
import Wallet from "lucide-react/icons/wallet";
import {
  createExpense,
  deleteExpense,
  getExpense,
  listProjectExpenses,
  replaceExpense,
} from "../api/expenses";
import { listProjects } from "../api/projects";
import ExpenseDetailsModal from "../components/ExpenseDetailsModal";
import ExpenseFormModal from "../components/ExpenseFormModal";
import { getApiErrorMessage as getErrorMessage } from "../utils/apiErrors";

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

function StatCard({ label, value, hint, icon: Icon, tone }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)]">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`grid size-10 place-items-center rounded-xl ${tone}`}>
          <Icon aria-hidden="true" size={19} />
        </span>
      </div>
      <p className="mt-4 truncate text-2xl font-semibold tracking-tight text-slate-950" title={String(value)}>
        {value}
      </p>
      {hint && <p className="mt-1 truncate text-xs text-slate-500">{hint}</p>}
    </article>
  );
}

function ExpenseCard({ expense, projectName, onView, onEdit, onDelete, deleting }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <span className="inline-flex max-w-full rounded-full bg-sage-50 px-2.5 py-1 text-[11px] font-semibold text-sage-700 ring-1 ring-inset ring-sage-100">
            <span className="truncate">{expense.category}</span>
          </span>
          <h3 className="mt-3 line-clamp-2 text-base font-semibold leading-6 text-slate-950">
            {expense.description || "Expense record"}
          </h3>
          <p className="mt-1 truncate text-sm text-slate-500">{projectName || "Project unavailable"}</p>
        </div>
        <p className="shrink-0 text-right text-base font-semibold text-slate-950">
          {formatCurrency(expense.amount)}
        </p>
      </div>

      <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
        <CalendarDays aria-hidden="true" className="text-slate-400" size={16} />
        <span>{formatDate(expense.expense_date)}</span>
      </div>

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <button
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-sage-200 hover:bg-sage-50 hover:text-sage-700"
          onClick={() => onView(expense.id)}
          type="button"
        >
          <Eye aria-hidden="true" size={15} />
          View
        </button>
        <button
          aria-label={`Edit ${expense.category} expense`}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-sage-200 hover:bg-sage-50 hover:text-sage-700"
          onClick={() => onEdit(expense)}
          type="button"
        >
          <Pencil aria-hidden="true" size={15} />
        </button>
        <button
          aria-label={`Delete ${expense.category} expense`}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-danger-600 transition hover:border-danger-200 hover:bg-danger-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={deleting}
          onClick={() => onDelete(expense)}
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
          <p className="text-sm font-semibold text-danger-900">We couldn’t load your expenses</p>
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

function BudgetOverview({ rows }) {
  return (
    <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] shadow-sm shadow-[0_1px_2px_var(--theme-shadow)]">
      <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-sage-50 text-sage-600">
            <Wallet aria-hidden="true" size={19} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-950">Budget overview</h2>
            <p className="mt-1 text-sm text-slate-500">
              Recorded expenses are compared with planned budgets and do not update project actual cost.
            </p>
          </div>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="px-6 py-8 text-center text-sm text-slate-500">Create a project to see its budget overview.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5 sm:px-6">Project</th>
                <th className="px-5 py-3.5 text-right">Planned budget</th>
                <th className="px-5 py-3.5 text-right">Recorded expenses</th>
                <th className="px-5 py-3.5 text-right">Remaining budget</th>
                <th className="px-5 py-3.5 sm:px-6">Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const utilization = row.plannedBudget > 0
                  ? (row.recordedExpenses / row.plannedBudget) * 100
                  : null;
                const barWidth = utilization === null ? 0 : Math.min(Math.max(utilization, 0), 100);
                const progressTone = utilization > 100
                  ? "bg-danger-500"
                  : utilization >= 80
                    ? "bg-warning-500"
                    : "bg-[var(--theme-accent)]";
                return (
                  <tr key={row.project.id}>
                    <td className="px-5 py-4 font-medium text-slate-900 sm:px-6">{row.project.name}</td>
                    <td className="px-5 py-4 text-right text-slate-600">{formatCurrency(row.plannedBudget)}</td>
                    <td className="px-5 py-4 text-right font-medium text-slate-900">{formatCurrency(row.recordedExpenses)}</td>
                    <td className={`px-5 py-4 text-right font-medium ${row.remaining < 0 ? "text-danger-600" : "text-slate-700"}`}>
                      {formatCurrency(row.remaining)}
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div
                          aria-label={utilization === null ? "No planned budget" : `Budget utilized ${Math.round(utilization)} percent`}
                          aria-valuemax={100}
                          aria-valuemin={0}
                          aria-valuenow={utilization === null ? 0 : Math.min(Math.round(utilization), 100)}
                          className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100"
                          role="progressbar"
                        >
                          <div className={`h-full rounded-full ${progressTone}`} style={{ width: `${barWidth}%` }} />
                        </div>
                        <span className={`whitespace-nowrap text-xs font-semibold ${utilization > 100 ? "text-danger-600" : "text-slate-600"}`}>
                          {utilization === null ? "N/A" : `${Math.round(utilization)}%`}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function Expenses() {
  const [projects, setProjects] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dateSort, setDateSort] = useState("newest");
  const [editingExpense, setEditingExpense] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [detailExpense, setDetailExpense] = useState(null);
  const [detailExpenseId, setDetailExpenseId] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const loadData = useCallback(async () => {
    const projectData = await listProjects();
    const expenseLists = await Promise.all(
      projectData.map((project) => listProjectExpenses(project.id)),
    );
    return { projects: projectData, expenses: expenseLists.flat() };
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadData()
      .then((data) => {
        if (!cancelled) {
          setProjects(data.projects);
          setExpenses(data.expenses);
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
      setExpenses(data.expenses);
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
  const categories = useMemo(
    () => [...new Set(expenses.map((expense) => expense.category).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [expenses],
  );

  const visibleExpenses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return expenses
      .filter((expense) => {
        const matchesText =
          expense.category.toLowerCase().includes(normalizedQuery) ||
          (expense.description ?? "").toLowerCase().includes(normalizedQuery) ||
          (projectNames.get(String(expense.project_id)) ?? "").toLowerCase().includes(normalizedQuery);
        const matchesProject =
          projectFilter === "all" || String(expense.project_id) === projectFilter;
        const matchesCategory =
          categoryFilter === "all" || expense.category === categoryFilter;
        return matchesText && matchesProject && matchesCategory;
      })
      .sort((a, b) => {
        const dateComparison = a.expense_date.localeCompare(b.expense_date);
        if (dateComparison !== 0) return dateSort === "newest" ? -dateComparison : dateComparison;
        return dateSort === "newest" ? b.id - a.id : a.id - b.id;
      });
  }, [expenses, query, projectFilter, categoryFilter, dateSort, projectNames]);

  const statistics = useMemo(() => {
    const categoryTotals = new Map();
    let amount = 0;
    for (const expense of expenses) {
      const expenseAmount = Number(expense.amount) || 0;
      amount += expenseAmount;
      const categoryKey = expense.category.trim();
      const current = categoryTotals.get(categoryKey) ?? 0;
      categoryTotals.set(categoryKey, current + expenseAmount);
    }
    const highestCategory = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1])[0];
    return {
      amount,
      count: expenses.length,
      highestCategory: highestCategory?.[0] ?? "No expenses",
      highestCategoryAmount: highestCategory?.[1] ?? 0,
    };
  }, [expenses]);
  const statisticsUnavailable = loading || Boolean(loadError);

  const budgetRows = useMemo(() => {
    const expenseTotals = new Map();
    for (const expense of expenses) {
      const projectId = String(expense.project_id);
      expenseTotals.set(
        projectId,
        (expenseTotals.get(projectId) ?? 0) + (Number(expense.amount) || 0),
      );
    }
    return projects.map((project) => {
      const plannedBudget = Number(project.planned_budget) || 0;
      const recordedExpenses = expenseTotals.get(String(project.id)) ?? 0;
      return {
        project,
        plannedBudget,
        recordedExpenses,
        remaining: plannedBudget - recordedExpenses,
      };
    });
  }, [expenses, projects]);

  const closeForm = useCallback(() => {
    if (saving) return;
    setShowForm(false);
    setEditingExpense(null);
    setSaveError("");
  }, [saving]);

  const openCreateForm = () => {
    setEditingExpense(null);
    setSaveError("");
    setShowForm(true);
  };

  const openEditForm = (expense) => {
    setEditingExpense(expense);
    setSaveError("");
    setShowForm(true);
  };

  const handleSave = async (expenseData) => {
    setSaving(true);
    setSaveError("");
    try {
      const { project_id: projectId, ...expenseFields } = expenseData;
      if (editingExpense) {
        const updated = await replaceExpense(editingExpense.id, {
          ...expenseFields,
          project_id: projectId,
        });
        setExpenses((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        );
      } else {
        const created = await createExpense(projectId, expenseFields);
        setExpenses((current) => [created, ...current]);
      }
      setShowForm(false);
      setEditingExpense(null);
    } catch (error) {
      setSaveError(getErrorMessage(error, "Your changes could not be saved. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (expense) => {
    const confirmed = window.confirm(
      `Delete this ${expense.category.toLowerCase()} expense of ${formatCurrency(expense.amount)}?`,
    );
    if (!confirmed) return;

    setDeletingId(expense.id);
    setActionError("");
    try {
      await deleteExpense(expense.id);
      setExpenses((current) => current.filter((item) => item.id !== expense.id));
    } catch (error) {
      setActionError(getErrorMessage(error, "The expense could not be deleted. Please try again."));
    } finally {
      setDeletingId(null);
    }
  };

  const loadExpenseDetails = async (expenseId) => {
    setDetailExpenseId(expenseId);
    setDetailExpense(null);
    setDetailLoading(true);
    setDetailError("");
    try {
      setDetailExpense(await getExpense(expenseId));
    } catch (error) {
      setDetailError(getErrorMessage(error, "Expense details could not be loaded."));
    } finally {
      setDetailLoading(false);
    }
  };

  const clearFilters = () => {
    setQuery("");
    setProjectFilter("all");
    setCategoryFilter("all");
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--theme-page)] text-slate-900">
      <main className="mx-auto max-w-7xl px-4 pb-14 pt-7 sm:px-6 sm:pt-10 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-sage-600">Financial overview</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Expenses</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Record project spending and compare it with planned budgets.
            </p>
          </div>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-sage-600/20 transition hover:bg-[var(--theme-accent-button-hover)] focus:outline-none focus:ring-4 focus:ring-sage-200 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={projects.length === 0 || loading}
            onClick={openCreateForm}
            type="button"
          >
            <Plus aria-hidden="true" size={18} />
            Record expense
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

        <section aria-label="Expense statistics" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={CircleDollarSign}
            label="Total expenses"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : statistics.count}
          />
          <StatCard
            icon={Wallet}
            label="Total amount spent"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : formatCurrency(statistics.amount)}
          />
          <StatCard
            icon={CheckCircle2}
            label="Expense records in view"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : visibleExpenses.length}
          />
          <StatCard
            icon={CircleAlert}
            label="Highest expense category"
            hint={statisticsUnavailable || statistics.highestCategory === "No expenses" ? "" : formatCurrency(statistics.highestCategoryAmount)}
            tone="bg-warning-50 text-warning-600"
            value={statisticsUnavailable ? "—" : statistics.highestCategory}
          />
        </section>

        {loading ? (
          <div className="mt-8 grid min-h-40 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)]">
            <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
              <LoaderCircle aria-hidden="true" className="animate-spin text-sage-600" size={19} />
              Loading expense and budget data...
            </div>
          </div>
        ) : loadError ? (
          <div className="mt-8">
            <ErrorNotice message={loadError} onRetry={retryLoad} />
          </div>
        ) : (
          <>
            <BudgetOverview rows={budgetRows} />

            <section className="mt-9">
              <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-950">Expense records</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {visibleExpenses.length} of {expenses.length} records
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 xl:flex">
                  <label className="relative block sm:col-span-2 xl:w-64">
                    <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                    <input
                      aria-label="Search expenses"
                      className="w-full rounded-xl border border-slate-200 bg-[var(--theme-surface)] py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search expenses"
                      type="search"
                      value={query}
                    />
                  </label>
                  <select
                    aria-label="Filter expenses by project"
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
                    aria-label="Filter expenses by category"
                    className="rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                    onChange={(event) => setCategoryFilter(event.target.value)}
                    value={categoryFilter}
                  >
                    <option value="all">All categories</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort expenses by date"
                    className="rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                    onChange={(event) => setDateSort(event.target.value)}
                    value={dateSort}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                  </select>
                </div>
              </div>

              <div className="pt-5">
                {projects.length === 0 ? (
                  <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-10 text-center">
                    <div className="max-w-sm">
                      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sage-50 text-sage-600">
                        <BriefcaseBusiness aria-hidden="true" size={22} />
                      </span>
                      <h3 className="mt-4 text-base font-semibold text-slate-950">Create a project first</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        Expenses are assigned to projects. Add a project before recording spending.
                      </p>
                      <Link
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--theme-accent-button-hover)]"
                        to="/projects"
                      >
                        View projects
                      </Link>
                    </div>
                  </div>
                ) : expenses.length === 0 ? (
                  <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-10 text-center">
                    <div className="max-w-sm">
                      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sage-50 text-sage-600">
                        <Wallet aria-hidden="true" size={22} />
                      </span>
                      <h3 className="mt-4 text-base font-semibold text-slate-950">No expenses recorded</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        Record a project expense to track spending against planned budgets.
                      </p>
                      <button
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--theme-accent-button-hover)]"
                        onClick={openCreateForm}
                        type="button"
                      >
                        <Plus aria-hidden="true" size={17} />
                        Record expense
                      </button>
                    </div>
                  </div>
                ) : visibleExpenses.length === 0 ? (
                  <div className="grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)] px-6 py-10 text-center">
                    <div>
                      <Search aria-hidden="true" className="mx-auto text-slate-400" size={23} />
                      <h3 className="mt-3 text-sm font-semibold text-slate-900">No matching expenses</h3>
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
                    {visibleExpenses.map((expense) => (
                      <ExpenseCard
                        deleting={deletingId === expense.id}
                        expense={expense}
                        key={expense.id}
                        onDelete={handleDelete}
                        onEdit={openEditForm}
                        onView={loadExpenseDetails}
                        projectName={projectNames.get(String(expense.project_id))}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {showForm && (
        <ExpenseFormModal
          expense={editingExpense}
          onClose={closeForm}
          onSubmit={handleSave}
          projects={projects}
          saveError={saveError}
          saving={saving}
        />
      )}
      {detailExpenseId !== null && (
        <ExpenseDetailsModal
          error={detailError}
          expense={detailExpense}
          loading={detailLoading}
          onClose={() => {
            setDetailExpenseId(null);
            setDetailExpense(null);
            setDetailError("");
          }}
          onRetry={() => loadExpenseDetails(detailExpenseId)}
          projectName={detailExpense ? projectNames.get(String(detailExpense.project_id)) : ""}
        />
      )}
    </div>
  );
}
