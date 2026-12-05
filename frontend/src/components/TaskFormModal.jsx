import { useState } from "react";
import CalendarDays from "lucide-react/icons/calendar-days";
import Clock3 from "lucide-react/icons/clock-3";
import X from "lucide-react/icons/x";
import useAccessibleDialog from "../hooks/useAccessibleDialog";

const STATUSES = ["pending", "in_progress", "completed", "blocked", "cancelled"];
const PRIORITIES = ["low", "medium", "high", "urgent"];

function getInitialForm(task, defaultProjectId) {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    project_id: String(task?.project_id ?? defaultProjectId ?? ""),
    status: task?.status ?? "pending",
    priority: task?.priority ?? "medium",
    estimated_hours: task?.estimated_hours ?? "0",
    actual_hours: task?.actual_hours ?? "0",
    start_date: task?.start_date ?? "",
    due_date: task?.due_date ?? "",
  };
}

function validateForm(form) {
  const errors = {};
  if (!form.title.trim()) errors.title = "Enter a task title.";
  if (form.title.length > 150) errors.title = "Use 150 characters or fewer.";
  if (!form.project_id) errors.project_id = "Select a project.";

  for (const field of ["estimated_hours", "actual_hours"]) {
    const value = String(form[field]).trim();
    if (!/^\d{1,6}(?:\.\d{1,2})?$/.test(value)) {
      errors[field] = "Enter a non-negative number with up to 6 digits and 2 decimals.";
    }
  }

  if (form.start_date && form.due_date && form.due_date < form.start_date) {
    errors.due_date = "Due date cannot be before the start date.";
  }

  return errors;
}

export default function TaskFormModal({
  task,
  projects,
  saving,
  saveError,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() => getInitialForm(task, projects[0]?.id));
  const [errors, setErrors] = useState({});
  const isEditing = Boolean(task);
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
      title: form.title.trim(),
      description: form.description.trim() || null,
      project_id: Number(form.project_id),
      estimated_hours: form.estimated_hours,
      actual_hours: form.actual_hours,
      start_date: form.start_date || null,
      due_date: form.due_date || null,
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
        aria-labelledby="task-form-title"
        aria-modal="true"
        className="max-h-[min(92vh,820px)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-[var(--theme-surface)] shadow-[0_25px_50px_-12px_var(--theme-shadow)]"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-600">
              Task workspace
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950" id="task-form-title">
              {isEditing ? "Edit task" : "Create a task"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Keep ownership, priority, and delivery estimates current.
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
            <p className="rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
              {saveError}
            </p>
          )}

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="task-title">
              Task title <span className="text-danger-600">*</span>
            </label>
            <input
              autoFocus
              className={fieldClass}
              id="task-title"
              maxLength={150}
              name="title"
              onChange={updateField}
              placeholder="e.g. Review onboarding flow"
              required
              value={form.title}
            />
            {errors.title && <p className="mt-1 text-xs text-danger-600">{errors.title}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="task-description">
              Description
            </label>
            <textarea
              className={`${fieldClass} min-h-24 resize-y`}
              id="task-description"
              name="description"
              onChange={updateField}
              placeholder="Add context or acceptance notes"
              rows={3}
              value={form.description}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="task-project">
              Project <span className="text-danger-600">*</span>
            </label>
            <select
              className={fieldClass}
              id="task-project"
              name="project_id"
              onChange={updateField}
              required
              value={form.project_id}
            >
              <option value="">Select a project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
            {errors.project_id && <p className="mt-1 text-xs text-danger-600">{errors.project_id}</p>}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="task-status">Status</label>
              <select className={fieldClass} id="task-status" name="status" onChange={updateField} value={form.status}>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>{status.replace("_", " ")}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="task-priority">Priority</label>
              <select className={fieldClass} id="task-priority" name="priority" onChange={updateField} value={form.priority}>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {[
              ["estimated_hours", "Estimated hours"],
              ["actual_hours", "Actual hours"],
            ].map(([field, label]) => (
              <div key={field}>
                <label className="text-sm font-medium text-slate-700" htmlFor={`task-${field}`}>
                  {label}
                </label>
                <div className="relative">
                  <Clock3 aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    className={`${fieldClass} pl-9`}
                    id={`task-${field}`}
                    inputMode="decimal"
                    name={field}
                    onChange={updateField}
                    required
                    step="0.01"
                    type="number"
                    min="0"
                    value={form[field]}
                  />
                </div>
                {errors[field] && <p className="mt-1 text-xs text-danger-600">{errors[field]}</p>}
              </div>
            ))}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="task-start-date">Start date</label>
              <div className="relative">
                <CalendarDays aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  className={`${fieldClass} pl-9`}
                  id="task-start-date"
                  name="start_date"
                  onChange={updateField}
                  type="date"
                  value={form.start_date}
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="task-due-date">Due date</label>
              <input
                className={fieldClass}
                id="task-due-date"
                name="due_date"
                onChange={updateField}
                type="date"
                value={form.due_date}
              />
              {errors.due_date && <p className="mt-1 text-xs text-danger-600">{errors.due_date}</p>}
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
              disabled={saving || projects.length === 0}
              type="submit"
            >
              {saving ? "Saving..." : isEditing ? "Save changes" : "Create task"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
