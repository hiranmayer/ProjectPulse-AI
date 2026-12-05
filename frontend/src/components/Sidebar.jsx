import { NavLink } from "react-router-dom";
import BriefcaseBusiness from "lucide-react/icons/briefcase-business";
import CircleDollarSign from "lucide-react/icons/circle-dollar-sign";
import Activity from "lucide-react/icons/activity";
import LayoutDashboard from "lucide-react/icons/layout-dashboard";
import ListTodo from "lucide-react/icons/list-todo";
import ShieldAlert from "lucide-react/icons/shield-alert";
import UsersRound from "lucide-react/icons/users-round";
import X from "lucide-react/icons/x";

const navigationItems = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, end: true },
  { label: "Projects", to: "/projects", icon: BriefcaseBusiness },
  { label: "Tasks", to: "/tasks", icon: ListTodo },
  { label: "Team", to: "/team-members", icon: UsersRound },
  { label: "Expenses", to: "/expenses", icon: CircleDollarSign },
  { label: "Risk Management", to: "/risks", icon: ShieldAlert },
  { label: "EVM", to: "/evm", icon: Activity },
  { label: "Analytics", to: "/analytics", icon: Activity },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <button
          aria-label="Close navigation menu"
          className="fixed inset-0 z-40 bg-[var(--theme-overlay-strong)] lg:hidden"
          onClick={onClose}
          type="button"
        />
      )}
      <aside
        aria-label="Main navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[var(--theme-border-subtle)] bg-[var(--theme-page)] text-slate-200 transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        id="sidebar-navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--theme-border-subtle)] px-5">
          <NavLink
            aria-label="ProjectPulse AI home"
            className="flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sage-400"
            onClick={onClose}
            to="/dashboard"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-sage-50 text-sage-700">
              <BriefcaseBusiness aria-hidden="true" size={18} />
            </span>
            <span className="text-sm font-semibold tracking-tight text-[var(--theme-text-primary)]">
              ProjectPulse <span className="text-sage-700">AI</span>
            </span>
          </NavLink>
          <button
            aria-label="Close navigation menu"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-[var(--theme-input)] hover:text-[var(--theme-text-primary)] lg:hidden"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <nav aria-label="Workspace" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-5">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Workspace
          </p>
          {navigationItems.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              aria-label={label}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 ${
                  isActive
                    ? "bg-sage-50 text-sage-700"
                    : "text-slate-400 hover:bg-[var(--theme-surface-raised)] hover:text-slate-100"
                }`
              }
              end={end}
              key={to}
              onClick={onClose}
              to={to}
            >
              <Icon aria-hidden="true" size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[var(--theme-border-subtle)] px-5 py-4">
          <p className="text-xs font-medium text-slate-500">ProjectPulse AI</p>
          <p className="mt-1 text-[11px] text-slate-600">Project workspace</p>
        </div>
      </aside>
    </>
  );
}
