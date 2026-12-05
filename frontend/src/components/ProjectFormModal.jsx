import { useState } from "react";
import CalendarDays from "lucide-react/icons/calendar-days";
import CircleDollarSign from "lucide-react/icons/circle-dollar-sign";
import X from "lucide-react/icons/x";
import useAccessibleDialog from "../hooks/useAccessibleDialog";

const STATUSES = ["planning", "active", "on_hold", "completed", "cancelled"];

function getInitialForm(project) {
  return {
    name: project?.name ?? "",
    description: project?.description ?? "",
    status: project?.status ?? "planning",
    planned_budget: project?.planned_budget ?? "",
    actual_cost: project?.actual_cost ?? "0",
    start_date: project?.start_date ?? "",
    deadline: project?.deadline ?? "",
  };
}

function validateForm(form) {
  const errors = {};
  const name = form.name.trim();

  if (!name) errors.name = "Enter a project name.";
  else if (name.length > 150) errors.name = "Use 150 characters or fewer.";

  for (const field of ["planned_budget", "actual_cost"]) {
    const value = form[field];
    if (value === "" && field === "planned_budget") {
      errors[field] = "Enter a planned budget.";
    } else if (value !== "" && !/^\d{1,10}(?:\.\d{1,2})?$/.test(value)) {
      errors[field] = "Enter a non-negative amount with up to 2 decimal places.";
    }
  }

  if (
    form.start_date &&
    form.deadline &&
    form.deadline < form.start_date
  ) {
    errors.deadline = "Deadline cannot be before the start date.";
  }

  return errors;
}

export default function ProjectFormModal({
  project,
  saving,
  saveError,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() => getInitialForm(project));
  const [errors, setErrors] = useState({});
  const isEditing = Boolean(project);
  const dialogRef = useAccessibleDialog(onClose, saving);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateForm(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    await onSubmit({
      ...form,
      name: form.name.trim(),
      description: form.description.trim() || null,
      planned_budget: form.planned_budget,
      actual_cost: form.actual_cost === "" ? "0" : form.actual_cost,
      start_date: form.start_date || null,
      deadline: form.deadline || null,
    });
  };

  const fieldClass =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sage-400 focus:ring-4 focus:ring-sage-100";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--theme-overlay)] p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        aria-labelledby="project-form-title"
        aria-modal="true"
        className="max-h-[min(92vh,760px)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-[var(--theme-surface)] shadow-[0_25px_50px_-12px_var(--theme-shadow)]"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-600">
              Project workspace
            </p>
            <h2
              className="mt-1 text-xl font-semibold tracking-tight text-slate-950"
              id="project-form-title"
            >
              {isEditing ? "Edit project" : "Create a project"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Keep scope and budget details up to date.
            </p>
          </div>
          <button
            aria-label="Close dialog"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
            disabled={saving}
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={19} />
          </button>
        </div>

        <form className="space-y-5 px-6 py-6 sm:px-8" onSubmit={handleSubmit}>
          {saveError && (
            <p
              className="rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800"
              role="alert"
            >
              {saveError}
            </p>
          )}
          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="project-name">
              Project name <span className="text-danger-600">*</span>
            </label>
            <input
              autoFocus
              className={fieldClass}
              id="project-name"
              maxLength={150}
              name="name"
              onChange={updateField}
              placeholder="e.g. Website redesign"
              required
              value={form.name}
            />
            {errors.name && <p className="mt-1 text-xs text-danger-600">{errors.name}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="project-description">
              Description
            </label>
            <textarea
              className={`${fieldClass} min-h-24 resize-y`}
              id="project-description"
              name="description"
              onChange={updateField}
              placeholder="What are you building and why?"
              rows={3}
              value={form.description}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="project-status">
                Status
              </label>
              <select
                className={fieldClass}
                id="project-status"
                name="status"
                onChange={updateField}
                value={form.status}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="planned-budget">
                Planned budget <span className="text-danger-600">*</span>
              </label>
              <div className="relative">
                <CircleDollarSign
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={17}
                />
                <input
                  className={`${fieldClass} pl-9`}
                  id="planned-budget"
                  inputMode="decimal"
                  name="planned_budget"
                  onChange={updateField}
                  placeholder="0.00"
                  required
                  value={form.planned_budget}
                />
              </div>
              {errors.planned_budget && (
                <p className="mt-1 text-xs text-danger-600">{errors.planned_budget}</p>
              )}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="actual-cost">
                Actual cost
              </label>
              <input
                className={fieldClass}
                id="actual-cost"
                inputMode="decimal"
                name="actual_cost"
                onChange={updateField}
                placeholder="0.00"
                value={form.actual_cost}
              />
              {errors.actual_cost && (
                <p className="mt-1 text-xs text-danger-600">{errors.actual_cost}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-slate-700" htmlFor="start-date">
                  Start date
                </label>
                <div className="relative">
                  <CalendarDays
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                  />
                  <input
                    className={`${fieldClass} pl-9`}
                    id="start-date"
                    name="start_date"
                    onChange={updateField}
                    type="date"
                    value={form.start_date}
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700" htmlFor="deadline">
                  Deadline
                </label>
                <input
                  className={fieldClass}
                  id="deadline"
                  name="deadline"
                  onChange={updateField}
                  type="date"
                  value={form.deadline}
                />
                {errors.deadline && (
                  <p className="mt-1 text-xs text-danger-600">{errors.deadline}</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              disabled={saving}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="rounded-xl bg-[var(--theme-accent-button)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--theme-accent-button-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              disabled={saving}
              type="submit"
            >
              {saving ? "Saving..." : isEditing ? "Save changes" : "Create project"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
