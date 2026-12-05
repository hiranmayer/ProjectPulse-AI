import CircleAlert from "lucide-react/icons/circle-alert";
import LoaderCircle from "lucide-react/icons/loader-circle";
import X from "lucide-react/icons/x";
import useAccessibleDialog from "../hooks/useAccessibleDialog";

function displayDate(value) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function displayHours(value) {
  return `${Number(value) || 0} h`;
}

export default function TaskDetailsModal({ task, projectName, loading, error, onRetry, onClose }) {
  const dialogRef = useAccessibleDialog(onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--theme-overlay)] p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="task-details-title"
        aria-modal="true"
        className="max-h-[min(90vh,680px)] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-[var(--theme-surface)] shadow-[0_25px_50px_-12px_var(--theme-shadow)]"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-600">Task details</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950" id="task-details-title">
              {task?.title ?? "View task"}
            </h2>
          </div>
          <button
            aria-label="Close dialog"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={19} />
          </button>
        </div>
        <div className="px-6 py-6 sm:px-8">
          {loading ? (
            <div className="flex min-h-36 items-center justify-center gap-3 text-sm text-slate-500" role="status">
              <LoaderCircle aria-hidden="true" className="animate-spin text-sage-600" size={19} />
              Loading task details...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-danger-200 bg-danger-50 px-4 py-3" role="alert">
              <div className="flex gap-3 text-sm text-danger-800">
                <CircleAlert aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
                <div>
                  <p>{error}</p>
                  <button className="mt-2 font-semibold underline" onClick={onRetry} type="button">Try again</button>
                </div>
              </div>
            </div>
          ) : task ? (
            <>
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {task.description || "No description added."}
              </p>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">Project</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{projectName || "Project unavailable"}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">Status</dt>
                  <dd className="mt-1 text-sm font-semibold capitalize text-slate-900">{task.status?.replace("_", " ") ?? "Not set"}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">Priority</dt>
                  <dd className="mt-1 text-sm font-semibold capitalize text-slate-900">{task.priority ?? "Not set"}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">Estimated / actual</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">
                    {displayHours(task.estimated_hours)} / {displayHours(task.actual_hours)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">Start date</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{displayDate(task.start_date)}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">Due date</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{displayDate(task.due_date)}</dd>
                </div>
              </dl>
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}
