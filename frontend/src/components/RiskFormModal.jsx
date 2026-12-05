import { useState } from "react";
import CircleAlert from "lucide-react/icons/circle-alert";
import X from "lucide-react/icons/x";
import useAccessibleDialog from "../hooks/useAccessibleDialog";

function getInitialForm(risk, defaultProjectId) {
  return {
    project_id: String(risk?.project_id ?? defaultProjectId ?? ""),
    title: risk?.title ?? "",
    description: risk?.description ?? "",
    probability: risk?.probability ?? "0",
    impact: risk?.impact ?? "medium",
    mitigation_plan: risk?.mitigation_plan ?? "",
    status: risk?.status ?? "open",
  };
}

function validateForm(form) {
  const errors = {};
  if (!form.project_id) errors.project_id = "Select a project.";
  if (!form.title.trim()) errors.title = "Enter a risk title.";
  if (form.title.length > 150) errors.title = "Use 150 characters or fewer.";
  if (!form.impact.trim()) errors.impact = "Enter an impact value.";
  if (form.impact.length > 30) errors.impact = "Use 30 characters or fewer.";
  if (!form.status.trim()) errors.status = "Enter a status.";
  if (form.status.length > 30) errors.status = "Use 30 characters or fewer.";
  if (form.description.length > 5000) errors.description = "Use 5,000 characters or fewer.";
  if (form.mitigation_plan.length > 5000) {
    errors.mitigation_plan = "Use 5,000 characters or fewer.";
  }
  if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(String(form.probability).trim())) {
    errors.probability = "Enter a non-negative number with up to 3 digits and 2 decimals.";
  }
  return errors;
}

export default function RiskFormModal({
  risk,
  projects,
  saving,
  saveError,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() => getInitialForm(risk, projects[0]?.id));
  const [errors, setErrors] = useState({});
  const isEditing = Boolean(risk);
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
      title: form.title.trim(),
      description: form.description.trim() || null,
      probability: form.probability,
      impact: form.impact.trim(),
      mitigation_plan: form.mitigation_plan.trim() || null,
      status: form.status.trim(),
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
        aria-labelledby="risk-form-title"
        aria-modal="true"
        className="max-h-[min(92vh,820px)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-[var(--theme-surface)] shadow-[0_25px_50px_-12px_var(--theme-shadow)]"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-600">Risk register</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950" id="risk-form-title">
              {isEditing ? "Edit risk" : "Add a project risk"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Impact and status are free-form values to match the existing API.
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
            <label className="text-sm font-medium text-slate-700" htmlFor="risk-project">
              Project <span className="text-danger-600">*</span>
            </label>
            <select
              className={fieldClass}
              id="risk-project"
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
            <label className="text-sm font-medium text-slate-700" htmlFor="risk-title">
              Title <span className="text-danger-600">*</span>
            </label>
            <input
              autoFocus
              className={fieldClass}
              id="risk-title"
              maxLength={150}
              name="title"
              onChange={updateField}
              placeholder="e.g. Critical vendor dependency"
              required
              value={form.title}
            />
            {errors.title && <p className="mt-1 text-xs text-danger-600">{errors.title}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="risk-description">Description</label>
            <textarea
              className={`${fieldClass} min-h-24 resize-y`}
              id="risk-description"
              maxLength={5000}
              name="description"
              onChange={updateField}
              placeholder="Describe the event and its potential effect"
              rows={3}
              value={form.description}
            />
            {errors.description && <p className="mt-1 text-xs text-danger-600">{errors.description}</p>}
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="risk-probability">Probability</label>
              <input
                className={fieldClass}
                id="risk-probability"
                inputMode="decimal"
                max="999.99"
                min="0"
                name="probability"
                onChange={updateField}
                required
                step="0.01"
                type="number"
                value={form.probability}
              />
              {errors.probability && <p className="mt-1 text-xs text-danger-600">{errors.probability}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="risk-impact">Impact</label>
              <input
                className={fieldClass}
                id="risk-impact"
                maxLength={30}
                name="impact"
                onChange={updateField}
                placeholder="e.g. medium"
                required
                value={form.impact}
              />
              {errors.impact && <p className="mt-1 text-xs text-danger-600">{errors.impact}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="risk-status">Status</label>
              <input
                className={fieldClass}
                id="risk-status"
                maxLength={30}
                name="status"
                onChange={updateField}
                placeholder="e.g. open"
                required
                value={form.status}
              />
              {errors.status && <p className="mt-1 text-xs text-danger-600">{errors.status}</p>}
            </div>
          </div>
          <p className="-mt-3 flex items-start gap-2 text-xs leading-5 text-slate-500">
            <CircleAlert aria-hidden="true" className="mt-0.5 shrink-0" size={14} />
            Probability follows the existing numeric field precision. No fixed scale is assumed for impact.
          </p>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="risk-mitigation">
              Mitigation plan
            </label>
            <textarea
              className={`${fieldClass} min-h-28 resize-y`}
              id="risk-mitigation"
              maxLength={5000}
              name="mitigation_plan"
              onChange={updateField}
              placeholder="Describe prevention, response, or contingency steps"
              rows={4}
              value={form.mitigation_plan}
            />
            {errors.mitigation_plan && <p className="mt-1 text-xs text-danger-600">{errors.mitigation_plan}</p>}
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
              {saving ? "Saving..." : isEditing ? "Save changes" : "Add risk"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
