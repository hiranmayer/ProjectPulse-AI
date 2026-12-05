
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import Tasks from "./pages/Tasks";
import TeamMembers from "./pages/TeamMembers";
import Expenses from "./pages/Expenses";
import RiskManagement from "./pages/RiskManagement";
import AppShell from "./components/AppShell";
import ProtectedRoute from "./components/ProtectedRoute";

const EVM = lazy(() => import("./pages/EVM"));
const Analytics = lazy(() => import("./pages/Analytics"));

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/team-members" element={<TeamMembers />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/risks" element={<RiskManagement />} />
          <Route
            path="/evm"
            element={
              <Suspense
                fallback={
                  <div className="grid min-h-56 place-items-center text-sm text-slate-400" role="status">
                    Loading EVM dashboard...
                  </div>
                }
              >
                <EVM />
              </Suspense>
            }
          />
          <Route
            path="/analytics"
            element={
              <Suspense
                fallback={
                  <div className="grid min-h-56 place-items-center text-sm text-slate-400" role="status">
                    Loading analytics dashboard...
                  </div>
                }
              >
                <Analytics />
              </Suspense>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
