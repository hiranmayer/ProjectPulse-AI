import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import LogOut from "lucide-react/icons/log-out";
import Menu from "lucide-react/icons/menu";
import Sidebar from "./Sidebar";
import ThemeToggle from "./ThemeToggle";
import { useAuth } from "../context/AuthContext";

export default function AppShell() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sidebarOpen]);

  return (
    <div className="min-h-screen bg-[var(--theme-page)] text-slate-100">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--theme-border-subtle)] bg-[var(--theme-nav-bg)]/95 px-4 backdrop-blur sm:px-6">
          <button
            aria-expanded={sidebarOpen}
            aria-controls="sidebar-navigation"
            aria-label="Open navigation menu"
            className="inline-flex items-center justify-center rounded-lg border border-[var(--theme-border)] p-2 text-slate-300 transition hover:border-[var(--theme-accent)] hover:bg-[var(--theme-surface-raised)] hover:text-[var(--theme-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 lg:hidden"
            onClick={() => setSidebarOpen(true)}
            type="button"
          >
            <Menu aria-hidden="true" size={19} />
          </button>
          <div className="ml-auto flex items-center gap-3 sm:gap-5">
            <span className="max-w-40 truncate text-sm text-slate-300 sm:max-w-none">
              {user?.name}
            </span>
            <ThemeToggle />
            <button
              aria-label="Logout"
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--theme-border)] px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:border-[var(--theme-accent)] hover:bg-[var(--theme-surface-raised)] hover:text-[var(--theme-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 sm:px-3 sm:text-sm"
              onClick={logout}
              type="button"
            >
              <LogOut aria-hidden="true" size={16} />
              <span>Logout</span>
            </button>
          </div>
        </header>
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
