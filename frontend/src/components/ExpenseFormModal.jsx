import { useState } from "react";
import CalendarDays from "lucide-react/icons/calendar-days";
import CircleDollarSign from "lucide-react/icons/circle-dollar-sign";
import X from "lucide-react/icons/x";
import useAccessibleDialog from "../hooks/useAccessibleDialog";

function getInitialForm(expense, defaultProjectId) {
  return {
    project_id: String(expense?.project_id ?? defaultProjectId ?? ""),
    category: expense?.category ?? "",
    description: expense?.description ?? "",
    amount: expense?.amount ?? "",
    expense_date: expense?.expense_date ?? "",
  };
}

function validateForm(form) {
  const errors = {};
  if (!form.project_id) errors.project_id = "Select a project.";
  if (!form.category.trim()) errors.category = "Enter an expense category.";
  if (form.category.length > 100) errors.category = "Use 100 characters or fewer.";
  if (form.description.length > 2000) errors.description = "Use 2,000 characters or fewer.";
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(String(form.amount).trim())) {
    errors.amount = "Enter a non-negative amount with up to 10 digits and 2 decimals.";
  }
  if (!form.expense_date) errors.expense_date = "Choose an expense date.";
  return errors;
}

export default function ExpenseFormModal({
  expense,
  projects,
  saving,
  saveError,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() => getInitialForm(expense, projects[0]?.id));
  const [errors, setErrors] = useState({});
  const isEditing = Boolean(expense);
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
      project_id: Number(form.project_id),
      category: form.category.trim(),
      description: form.description.trim() || null,
      amount: form.amount,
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
        aria-labelledby="expense-form-title"
        aria-modal="true"
        className="max-h-[min(92vh,760px)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-[var(--theme-surface)] shadow-[0_25px_50px_-12px_var(--theme-shadow)]"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-600">Expense tracking</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950" id="expense-form-title">
              {isEditing ? "Edit expense" : "Record an expense"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">Recorded expenses are tracked separately from project actual cost.</p>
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
            <label className="text-sm font-medium text-slate-700" htmlFor="expense-project">
              Project <span className="text-danger-600">*</span>
            </label>
            <select
              className={fieldClass}
              id="expense-project"
              name="project_id"
              onChange={updateField}
              required
              value={form.project_id}
            >
              <option value="">Select a project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
            {errors.project_id && <p className="mt-1 text-xs text-danger-600">{errors.project_id}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="expense-category">
              Category <span className="text-danger-600">*</span>
            </label>
            <input
              className={fieldClass}
              id="expense-category"
              maxLength={100}
              name="category"
              onChange={updateField}
              placeholder="e.g. Software, travel, equipment"
              required
              value={form.category}
            />
            {errors.category && <p className="mt-1 text-xs text-danger-600">{errors.category}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="expense-description">Description</label>
            <textarea
              className={`${fieldClass} min-h-24 resize-y`}
              id="expense-description"
              maxLength={2000}
              name="description"
              onChange={updateField}
              placeholder="Add a note about this expense"
              rows={3}
              value={form.description}
            />
            {errors.description && <p className="mt-1 text-xs text-danger-600">{errors.description}</p>}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="expense-amount">
                Amount (INR) <span className="text-danger-600">*</span>
              </label>
              <div className="relative">
                <CircleDollarSign aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  className={`${fieldClass} pl-9`}
                  id="expense-amount"
                  inputMode="decimal"
                  max="9999999999.99"
                  min="0"
                  name="amount"
                  onChange={updateField}
                  required
                  step="0.01"
                  type="number"
                  value={form.amount}
                />
              </div>
              {errors.amount && <p className="mt-1 text-xs text-danger-600">{errors.amount}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="expense-date">
                Expense date <span className="text-danger-600">*</span>
              </label>
              <div className="relative">
                <CalendarDays aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  className={`${fieldClass} pl-9`}
                  id="expense-date"
                  name="expense_date"
                  onChange={updateField}
                  required
                  type="date"
                  value={form.expense_date}
                />
              </div>
              {errors.expense_date && <p className="mt-1 text-xs text-danger-600">{errors.expense_date}</p>}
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
              {saving ? "Saving..." : isEditing ? "Save changes" : "Record expense"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
