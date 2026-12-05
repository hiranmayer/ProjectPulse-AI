import { useState } from "react";
import CircleDollarSign from "lucide-react/icons/circle-dollar-sign";
import Clock3 from "lucide-react/icons/clock-3";
import X from "lucide-react/icons/x";
import useAccessibleDialog from "../hooks/useAccessibleDialog";

function getInitialForm(member, defaultProjectId) {
  return {
    name: member?.name ?? "",
    role: member?.role ?? "",
    project_id: String(member?.project_id ?? defaultProjectId ?? ""),
    hourly_rate: member?.hourly_rate ?? "0",
    availability_hours: member?.availability_hours ?? "40",
    skills: member?.skills ?? "",
  };
}

function validateForm(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Enter a team member name.";
  if (form.name.length > 120) errors.name = "Use 120 characters or fewer.";
  if (form.role.length > 100) errors.role = "Use 100 characters or fewer.";
  if (form.skills.length > 500) errors.skills = "Use 500 characters or fewer.";
  if (!form.project_id) errors.project_id = "Select a project.";

  const limits = {
    hourly_rate: 8,
    availability_hours: 6,
  };
  for (const [field, integerDigits] of Object.entries(limits)) {
    const value = String(form[field]).trim();
    const pattern = new RegExp(`^\\d{1,${integerDigits}}(?:\\.\\d{1,2})?$`);
    if (!pattern.test(value)) {
      errors[field] = `Enter a non-negative number with up to ${integerDigits} digits and 2 decimals.`;
    }
  }

  return errors;
}

export default function TeamMemberFormModal({
  member,
  projects,
  saving,
  saveError,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() => getInitialForm(member, projects[0]?.id));
  const [errors, setErrors] = useState({});
  const isEditing = Boolean(member);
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
      role: form.role.trim() || null,
      project_id: Number(form.project_id),
      hourly_rate: form.hourly_rate,
      availability_hours: form.availability_hours,
      skills: form.skills.trim() || null,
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
        aria-labelledby="team-member-form-title"
        aria-modal="true"
        className="max-h-[min(92vh,760px)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-[var(--theme-surface)] shadow-[0_25px_50px_-12px_var(--theme-shadow)]"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-600">
              Resource workspace
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950" id="team-member-form-title">
              {isEditing ? "Edit team member" : "Add a team member"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">Keep project assignment and capacity details current.</p>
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

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="member-name">
                Name <span className="text-danger-600">*</span>
              </label>
              <input
                autoFocus
                className={fieldClass}
                id="member-name"
                maxLength={120}
                name="name"
                onChange={updateField}
                placeholder="e.g. Alex Morgan"
                required
                value={form.name}
              />
              {errors.name && <p className="mt-1 text-xs text-danger-600">{errors.name}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="member-role">Role</label>
              <input
                className={fieldClass}
                id="member-role"
                maxLength={100}
                name="role"
                onChange={updateField}
                placeholder="e.g. Product Designer"
                value={form.role}
              />
              {errors.role && <p className="mt-1 text-xs text-danger-600">{errors.role}</p>}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="member-project">
              Project <span className="text-danger-600">*</span>
            </label>
            <select
              className={fieldClass}
              id="member-project"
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

          <div className="grid gap-5 sm:grid-cols-2">
            {[
              ["hourly_rate", "Hourly rate", CircleDollarSign, 8],
              ["availability_hours", "Available hours", Clock3, 6],
            ].map(([field, label, Icon, maxDigits]) => (
              <div key={field}>
                <label className="text-sm font-medium text-slate-700" htmlFor={`member-${field}`}>
                  {label}
                </label>
                <div className="relative">
                  <Icon aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    className={`${fieldClass} pl-9`}
                    id={`member-${field}`}
                    inputMode="decimal"
                    max={maxDigits === 8 ? "99999999.99" : "999999.99"}
                    min="0"
                    name={field}
                    onChange={updateField}
                    required
                    step="0.01"
                    type="number"
                    value={form[field]}
                  />
                </div>
                {errors[field] && <p className="mt-1 text-xs text-danger-600">{errors[field]}</p>}
              </div>
            ))}
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700" htmlFor="member-skills">Skills</label>
            <textarea
              className={`${fieldClass} min-h-24 resize-y`}
              id="member-skills"
              maxLength={500}
              name="skills"
              onChange={updateField}
              placeholder="e.g. React, accessibility, design systems"
              rows={3}
              value={form.skills}
            />
            {errors.skills && <p className="mt-1 text-xs text-danger-600">{errors.skills}</p>}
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
              {saving ? "Saving..." : isEditing ? "Save changes" : "Add member"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
