import CircleAlert from "lucide-react/icons/circle-alert";
import LoaderCircle from "lucide-react/icons/loader-circle";
import X from "lucide-react/icons/x";
import useAccessibleDialog from "../hooks/useAccessibleDialog";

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

export default function ExpenseDetailsModal({
  expense,
  projectName,
  loading,
  error,
  onRetry,
  onClose,
}) {
  const dialogRef = useAccessibleDialog(onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--theme-overlay)] p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="expense-details-title"
        aria-modal="true"
        className="max-h-[min(90vh,640px)] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-[var(--theme-surface)] shadow-[0_25px_50px_-12px_var(--theme-shadow)]"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-600">Expense details</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950" id="expense-details-title">
              {expense?.category ?? "View expense"}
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
              Loading expense details...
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
          ) : expense ? (
            <>
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {expense.description || "No description added."}
              </p>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">Project</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{projectName || "Project unavailable"}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">Category</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{expense.category}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">Amount</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{formatCurrency(expense.amount)}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">Expense date</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{formatDate(expense.expense_date)}</dd>
                </div>
              </dl>
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}
