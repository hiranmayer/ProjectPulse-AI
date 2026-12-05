import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import BriefcaseBusiness from "lucide-react/icons/briefcase-business";
import CircleAlert from "lucide-react/icons/circle-alert";
import CircleDollarSign from "lucide-react/icons/circle-dollar-sign";
import Clock3 from "lucide-react/icons/clock-3";
import LoaderCircle from "lucide-react/icons/loader-circle";
import Pencil from "lucide-react/icons/pencil";
import Plus from "lucide-react/icons/plus";
import Search from "lucide-react/icons/search";
import Trash2 from "lucide-react/icons/trash-2";
import UserRound from "lucide-react/icons/user-round";
import UsersRound from "lucide-react/icons/users-round";
import Eye from "lucide-react/icons/eye";
import {
  createTeamMember,
  deleteTeamMember,
  getTeamMember,
  listProjectTeamMembers,
  replaceTeamMember,
} from "../api/teamMembers";
import { listProjects } from "../api/projects";
import TeamMemberDetailsModal from "../components/TeamMemberDetailsModal";
import TeamMemberFormModal from "../components/TeamMemberFormModal";
import { getApiErrorMessage as getErrorMessage } from "../utils/apiErrors";

const EMPTY_MEMBERS = [];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function StatCard({ label, value, icon: Icon, tone }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)]">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`grid size-10 place-items-center rounded-xl ${tone}`}>
          <Icon aria-hidden="true" size={19} />
        </span>
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight text-slate-950">{value}</p>
    </article>
  );
}

function TeamMemberCard({ member, projectName, onView, onEdit, onDelete, deleting }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-[var(--theme-surface)] p-5 shadow-sm shadow-[0_1px_2px_var(--theme-shadow)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sage-50 text-sage-600">
          <UserRound aria-hidden="true" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <button
            className="truncate text-left text-base font-semibold text-slate-950 transition hover:text-sage-700"
            onClick={() => onView(member.id)}
            type="button"
          >
            {member.name}
          </button>
          <p className="mt-1 truncate text-sm text-slate-500">{member.role || "Role not set"}</p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
        <BriefcaseBusiness aria-hidden="true" className="shrink-0 text-slate-400" size={15} />
        <span className="truncate">{projectName || "Project unavailable"}</span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Hourly rate</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{formatCurrency(member.hourly_rate)} / h</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Available</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{Number(member.availability_hours) || 0} h</p>
        </div>
      </div>

      <div className="mt-4 min-h-14">
        <p className="text-xs font-medium text-slate-500">Skills</p>
        <p className="mt-1 line-clamp-2 text-sm leading-5 text-slate-600">
          {member.skills || "No skills listed."}
        </p>
      </div>

      <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <button
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-sage-200 hover:bg-sage-50 hover:text-sage-700"
          onClick={() => onView(member.id)}
          type="button"
        >
          <Eye aria-hidden="true" size={15} />
          View
        </button>
        <button
          aria-label={`Edit ${member.name}`}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-sage-200 hover:bg-sage-50 hover:text-sage-700"
          onClick={() => onEdit(member)}
          type="button"
        >
          <Pencil aria-hidden="true" size={15} />
        </button>
        <button
          aria-label={`Delete ${member.name}`}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-danger-600 transition hover:border-danger-200 hover:bg-danger-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={deleting}
          onClick={() => onDelete(member)}
          type="button"
        >
          {deleting ? <LoaderCircle aria-hidden="true" className="animate-spin" size={15} /> : <Trash2 aria-hidden="true" size={15} />}
        </button>
      </div>
    </article>
  );
}

function ErrorNotice({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-danger-200 bg-danger-50 px-5 py-4" role="alert">
      <div className="flex items-start gap-3">
        <CircleAlert aria-hidden="true" className="mt-0.5 shrink-0 text-danger-600" size={19} />
        <div className="flex-1">
          <p className="text-sm font-semibold text-danger-900">We couldn’t load your team</p>
          <p className="mt-1 text-sm text-danger-800">{message}</p>
          <button
            className="mt-3 text-sm font-semibold text-danger-900 underline decoration-danger-300 underline-offset-4 hover:decoration-danger-700"
            onClick={onRetry}
            type="button"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TeamMembers() {
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");
  const [memberResult, setMemberResult] = useState({ key: null, members: [], error: "" });
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [projectFilter, setProjectFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [editingMember, setEditingMember] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [detailMember, setDetailMember] = useState(null);
  const [detailMemberId, setDetailMemberId] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const loadProjects = useCallback(async () => {
    setProjectsLoading(true);
    setProjectsError("");
    try {
      setProjects(await listProjects());
    } catch (error) {
      setProjectsError(getErrorMessage(error, "Check your connection and try again."));
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    listProjects()
      .then((data) => {
        if (!cancelled) setProjects(data);
      })
      .catch((error) => {
        if (!cancelled) {
          setProjectsError(getErrorMessage(error, "Check your connection and try again."));
        }
      })
      .finally(() => {
        if (!cancelled) setProjectsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const memberRequestKey = `${projectFilter}:${refreshVersion}:${projects.map((project) => project.id).join(",")}`;
  const memberResultIsCurrent = memberResult.key === memberRequestKey && projects.length > 0;
  const members = memberResultIsCurrent ? memberResult.members : EMPTY_MEMBERS;
  const membersError = memberResultIsCurrent ? memberResult.error : "";
  const membersLoading = !projectsLoading && projects.length > 0 && !memberResultIsCurrent;

  useEffect(() => {
    if (projectsLoading || projects.length === 0) return undefined;
    let cancelled = false;
    const selectedProjects =
      projectFilter === "all"
        ? projects
        : projects.filter((project) => String(project.id) === projectFilter);

    Promise.all(selectedProjects.map((project) => listProjectTeamMembers(project.id)))
      .then((memberLists) => {
        if (!cancelled) {
          setMemberResult({ key: memberRequestKey, members: memberLists.flat(), error: "" });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setMemberResult({
            key: memberRequestKey,
            members: [],
            error: getErrorMessage(error, "Check your connection and try again."),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [projects, projectsLoading, projectFilter, refreshVersion, memberRequestKey]);

  const projectNames = useMemo(
    () => new Map(projects.map((project) => [String(project.id), project.name])),
    [projects],
  );

  const statistics = useMemo(
    () =>
      members.reduce(
        (totals, member) => {
          totals.count += 1;
          totals.hourlyRate += Number(member.hourly_rate) || 0;
          totals.availableHours += Number(member.availability_hours) || 0;
          return totals;
        },
        { count: 0, hourlyRate: 0, availableHours: 0 },
      ),
    [members],
  );
  const statisticsUnavailable =
    projectsLoading || membersLoading || Boolean(projectsError || membersError);

  const roles = useMemo(
    () =>
      [...new Set(members.map((member) => member.role?.trim()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [members],
  );

  const visibleMembers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return members.filter((member) => {
      const matchesSearch =
        member.name.toLowerCase().includes(normalizedQuery) ||
        (member.role ?? "").toLowerCase().includes(normalizedQuery);
      const matchesProject =
        projectFilter === "all" || String(member.project_id) === projectFilter;
      const matchesRole = roleFilter === "all" || member.role === roleFilter;
      return matchesSearch && matchesProject && matchesRole;
    });
  }, [members, query, projectFilter, roleFilter]);

  const closeForm = useCallback(() => {
    if (saving) return;
    setShowForm(false);
    setEditingMember(null);
    setSaveError("");
  }, [saving]);

  const openCreateForm = () => {
    setEditingMember(null);
    setSaveError("");
    setShowForm(true);
  };

  const openEditForm = (member) => {
    setEditingMember(member);
    setSaveError("");
    setShowForm(true);
  };

  const handleSave = async (memberData) => {
    setSaving(true);
    setSaveError("");
    try {
      const { project_id: projectId, ...memberFields } = memberData;
      if (editingMember) {
        await replaceTeamMember(editingMember.id, {
          ...memberFields,
          project_id: projectId,
        });
      } else {
        await createTeamMember(projectId, memberFields);
      }
      setShowForm(false);
      setEditingMember(null);
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      setSaveError(getErrorMessage(error, "Your changes could not be saved. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (member) => {
    const confirmed = window.confirm(`Remove "${member.name}" from the team?`);
    if (!confirmed) return;

    setDeletingId(member.id);
    setActionError("");
    try {
      await deleteTeamMember(member.id);
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      setActionError(getErrorMessage(error, "The team member could not be deleted. Please try again."));
    } finally {
      setDeletingId(null);
    }
  };

  const loadMemberDetails = async (memberId) => {
    setDetailMemberId(memberId);
    setDetailMember(null);
    setDetailLoading(true);
    setDetailError("");
    try {
      setDetailMember(await getTeamMember(memberId));
    } catch (error) {
      setDetailError(getErrorMessage(error, "Member details could not be loaded."));
    } finally {
      setDetailLoading(false);
    }
  };

  const retryMembers = () => setRefreshVersion((version) => version + 1);
  const clearFilters = () => {
    setQuery("");
    setProjectFilter("all");
    setRoleFilter("all");
    setRefreshVersion((version) => version + 1);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--theme-page)] text-slate-900">
      <main className="mx-auto max-w-7xl px-4 pb-14 pt-7 sm:px-6 sm:pt-10 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-sage-600">Resource overview</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Team members</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Track project assignments, hourly rates, and team capacity.
            </p>
          </div>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-sage-600/20 transition hover:bg-[var(--theme-accent-button-hover)] focus:outline-none focus:ring-4 focus:ring-sage-200 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={projects.length === 0 || projectsLoading}
            onClick={openCreateForm}
            type="button"
          >
            <Plus aria-hidden="true" size={18} />
            Add team member
          </button>
        </div>

        {projectsError && (
          <div className="mt-6">
            <ErrorNotice message={projectsError} onRetry={loadProjects} />
          </div>
        )}
        {actionError && (
          <div className="mt-6 rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">
            <div className="flex items-start justify-between gap-3">
              <span>{actionError}</span>
              <button
                aria-label="Dismiss message"
                className="font-semibold text-danger-700 hover:text-danger-950"
                onClick={() => setActionError("")}
                type="button"
              >
                ×
              </button>
            </div>
          </div>
        )}

        <section aria-label="Team member statistics" className="mt-8 grid gap-4 sm:grid-cols-3">
          <StatCard
            icon={UsersRound}
            label="Team members"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : statistics.count}
          />
          <StatCard
            icon={CircleDollarSign}
            label="Total hourly rate"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : `${formatCurrency(statistics.hourlyRate)} / h`}
          />
          <StatCard
            icon={Clock3}
            label="Available hours"
            tone="bg-sage-50 text-sage-600"
            value={statisticsUnavailable ? "—" : `${statistics.availableHours} h`}
          />
        </section>

        <section className="mt-9">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Team directory</h2>
              <p className="mt-1 text-sm text-slate-500">
                {projectsLoading || membersLoading
                  ? "Loading your team..."
                  : `${visibleMembers.length} of ${members.length} team members`}
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:flex">
              <label className="relative block sm:col-span-2 xl:w-64">
                <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                <input
                  aria-label="Search by team member name or role"
                  className="w-full rounded-xl border border-slate-200 bg-[var(--theme-surface)] py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search name or role"
                  type="search"
                  value={query}
                />
              </label>
              <select
                aria-label="Filter team members by project"
                className="rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                onChange={(event) => {
                  setProjectFilter(event.target.value);
                  setRefreshVersion((version) => version + 1);
                }}
                value={projectFilter}
              >
                <option value="all">All projects</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
              <select
                aria-label="Filter team members by role"
                className="rounded-xl border border-slate-200 bg-[var(--theme-surface)] px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sage-400 focus:ring-4 focus:ring-sage-100"
                onChange={(event) => setRoleFilter(event.target.value)}
                value={roleFilter}
              >
                <option value="all">All roles</option>
                {roles.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-5">
            {projectsLoading || membersLoading ? (
              <div className="grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)]">
                <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
                  <LoaderCircle aria-hidden="true" className="animate-spin text-sage-600" size={19} />
                  Loading team members...
                </div>
              </div>
            ) : projectsError ? null : membersError ? (
              <ErrorNotice message={membersError} onRetry={retryMembers} />
            ) : projects.length === 0 ? (
              <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-10 text-center">
                <div className="max-w-sm">
                  <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sage-50 text-sage-600">
                    <BriefcaseBusiness aria-hidden="true" size={22} />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-950">Create a project first</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Team members are assigned to a project. Add a project before building your team.
                  </p>
                  <Link
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--theme-accent-button-hover)]"
                    to="/projects"
                  >
                    View projects
                  </Link>
                </div>
              </div>
            ) : members.length === 0 ? (
              <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-slate-300 bg-[var(--theme-surface)] px-6 py-10 text-center">
                <div className="max-w-sm">
                  <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-sage-50 text-sage-600">
                    <UsersRound aria-hidden="true" size={22} />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-950">No team members yet</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Add people to your projects to track their skills, rates, and available time.
                  </p>
                  <button
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--theme-accent-button)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--theme-accent-button-hover)]"
                    onClick={openCreateForm}
                    type="button"
                  >
                    <Plus aria-hidden="true" size={17} />
                    Add team member
                  </button>
                </div>
              </div>
            ) : visibleMembers.length === 0 ? (
              <div className="grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-[var(--theme-surface)] px-6 py-10 text-center">
                <div>
                  <Search aria-hidden="true" className="mx-auto text-slate-400" size={23} />
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">No matching team members</h3>
                  <p className="mt-1 text-sm text-slate-500">Try another search or filter.</p>
                  <button
                    className="mt-3 text-sm font-semibold text-sage-600 hover:text-[var(--theme-accent-deep)]"
                    onClick={clearFilters}
                    type="button"
                  >
                    Clear filters
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleMembers.map((member) => (
                  <TeamMemberCard
                    deleting={deletingId === member.id}
                    key={member.id}
                    member={member}
                    onDelete={handleDelete}
                    onEdit={openEditForm}
                    onView={loadMemberDetails}
                    projectName={projectNames.get(String(member.project_id))}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {showForm && (
        <TeamMemberFormModal
          member={editingMember}
          onClose={closeForm}
          onSubmit={handleSave}
          projects={projects}
          saveError={saveError}
          saving={saving}
        />
      )}
      {detailMemberId !== null && (
        <TeamMemberDetailsModal
          error={detailError}
          loading={detailLoading}
          member={detailMember}
          onClose={() => {
            setDetailMemberId(null);
            setDetailMember(null);
            setDetailError("");
          }}
          onRetry={() => loadMemberDetails(detailMemberId)}
          projectName={detailMember ? projectNames.get(String(detailMember.project_id)) : ""}
        />
      )}
    </div>
  );
}
