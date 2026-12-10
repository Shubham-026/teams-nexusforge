"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import {
  getTasks,
  updateTaskStatus,
  getCRMLeads,
  updateCRMLeadStatus,
  getOutreachLeads,
} from "@/lib/supabase";
import {
  Task,
  CRMLead,
  OutreachLead,
  TaskStatus,
  LeadStatus,
  UserRole,
} from "@/lib/types";
import {
  calculateOutreachStats,
  formatOutreachDateShort,
  loadLocalOutreachLeads,
} from "@/lib/outreach";
import { getTaskAssigneeIds, getTaskAssignees } from "@/lib/taskUtils";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Briefcase,
  Kanban,
  MessageSquare,
} from "lucide-react";

export const UserDashboard: React.FC = () => {
  const { user, teamMember, role, isAdmin, isCEO, isSales, isLead, canAccessCRM } = useAuth();
  const { success, error: toastError } = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [leads, setLeads] = useState<CRMLead[]>([]);
  const [outreachLeads, setOutreachLeads] = useState<OutreachLead[]>([]);
  const [outreachFilter, setOutreachFilter] = useState<"all" | "issues" | "Sent" | "Pending">("all");
  const [loading, setLoading] = useState(true);

  const [taskFilter, setTaskFilter] = useState<"all" | TaskStatus>("all");
  const [taskViewScope, setTaskViewScope] = useState<"assigned" | "all">("assigned");

  const [leadStageFilter, setLeadStageFilter] = useState<string>("all");
  const [leadViewScope, setLeadViewScope] = useState<"assigned" | "all">(
    isAdmin || isCEO ? "all" : "assigned"
  );

  const isSalesOrLeadManager = canAccessCRM || isSales || isLead || isAdmin || isCEO;

  const fetchData = async () => {
    try {
      setLoading(true);
      const [fetchedTasks, fetchedLeads, fetchedOutreach] = await Promise.all([
        getTasks().catch(() => []),
        isSalesOrLeadManager ? getCRMLeads().catch(() => []) : Promise.resolve([]),
        isSalesOrLeadManager
          ? getOutreachLeads().catch(() => ({ leads: [] as OutreachLead[], tableMissing: true }))
          : Promise.resolve({ leads: [] as OutreachLead[], tableMissing: true }),
      ]);
      setTasks(fetchedTasks);
      setLeads(fetchedLeads);

      if (isSalesOrLeadManager) {
        const localOutreach = loadLocalOutreachLeads();
        const localById = new Map(localOutreach.map((l) => [l.id, l]));
        const cloudById = new Set(fetchedOutreach.leads.map((l) => l.id));
        const mergedOutreach = [
          ...fetchedOutreach.leads.map((c) => {
            const local = localById.get(c.id);
            return {
              ...c,
              statusReason: c.statusReason || local?.statusReason || null,
              rawText: c.rawText || local?.rawText || null,
              crmLeadId: c.crmLeadId || local?.crmLeadId || null,
            };
          }),
          ...localOutreach.filter((l) => !cloudById.has(l.id)),
        ].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setOutreachLeads(mergedOutreach);
      } else {
        setOutreachLeads([]);
      }
    } catch (err: any) {
      console.warn("Error fetching dashboard telemetry:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user, isSalesOrLeadManager]);

  const handleUpdateTaskStatus = async (taskId: string, newStatus: TaskStatus) => {
    try {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
      await updateTaskStatus(taskId, newStatus);
      success("Task updated", `Moved to ${newStatus.replace("_", " ")}`);
    } catch (err: any) {
      toastError("Update failed", err?.message || "Could not update task status");
      fetchData();
    }
  };

  const handleUpdateLeadStatus = async (leadId: string, newStatus: LeadStatus) => {
    try {
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l)));
      await updateCRMLeadStatus(leadId, newStatus);
      success("Deal updated", `Moved to ${newStatus.replace("_", " ")}`);
    } catch (err: any) {
      toastError("Update failed", err?.message || "Could not update lead status");
      fetchData();
    }
  };

  const currentUserId = user?.uid;
  const currentUserEmail = user?.email?.toLowerCase();

  const isAssignedToMe = (assignedTo?: string | null, memberEmail?: string | null) => {
    if (!assignedTo && !memberEmail) return false;
    if (assignedTo && (assignedTo === currentUserId || assignedTo === teamMember?.id)) return true;
    if (memberEmail && currentUserEmail && memberEmail.toLowerCase() === currentUserEmail) return true;
    return false;
  };

  const isTaskAssignedToMe = (task: Task) => {
    const ids = getTaskAssigneeIds(task);
    if (ids.some((id) => id === currentUserId || (teamMember?.id && id === teamMember.id))) {
      return true;
    }
    const members = getTaskAssignees(task);
    if (currentUserEmail && members.some((m) => m.email?.toLowerCase() === currentUserEmail)) {
      return true;
    }
    return isAssignedToMe(task.assigned_to, task.assigned_member?.email);
  };

  const relevantTasks =
    taskViewScope === "assigned" ? tasks.filter((t) => isTaskAssignedToMe(t)) : tasks;

  const displayTasks = relevantTasks.filter((t) =>
    taskFilter === "all" ? true : t.status === taskFilter
  );

  const myAssignedCount = tasks.filter((t) => isTaskAssignedToMe(t)).length;
  const myInProgressCount = tasks.filter(
    (t) => isTaskAssignedToMe(t) && (t.status === "in_progress" || t.status === "review")
  ).length;
  const myCompletedCount = tasks.filter((t) => isTaskAssignedToMe(t) && t.status === "done").length;

  const relevantLeads =
    leadViewScope === "assigned"
      ? leads.filter((l) => isAssignedToMe(l.assigned_to, l.assigned_member?.email))
      : leads;

  const displayLeads = relevantLeads.filter((l) => {
    if (leadStageFilter === "all") return true;
    if (leadStageFilter === "interested") {
      return l.status === "proposal_sent" || l.status === "negotiation";
    }
    if (leadStageFilter === "not_interested") {
      return l.status === "lost";
    }
    return l.status === leadStageFilter;
  });

  const totalLeadsCount = relevantLeads.length;
  const contactedCount = relevantLeads.filter((l) => l.status === "contacted").length;
  const interestedCount = relevantLeads.filter(
    (l) => l.status === "proposal_sent" || l.status === "negotiation"
  ).length;
  const wonCount = relevantLeads.filter((l) => l.status === "won").length;
  const lostCount = relevantLeads.filter((l) => l.status === "lost").length;
  const totalClosed = wonCount + lostCount;
  const conversionRate =
    totalClosed > 0
      ? Math.round((wonCount / totalClosed) * 100)
      : totalLeadsCount > 0
      ? Math.round((wonCount / totalLeadsCount) * 100)
      : 0;

  const pipelineValue = relevantLeads
    .filter((l) => l.status !== "lost")
    .reduce((sum, l) => sum + (Number(l.value) || 0), 0);

  const wonRevenue = relevantLeads
    .filter((l) => l.status === "won")
    .reduce((sum, l) => sum + (Number(l.value) || 0), 0);

  const roleTitles: Record<UserRole, string> = {
    admin: "Admin / CTO",
    ceo: "CEO",
    sales_manager: "Sales Manager",
    lead_manager: "Lead Manager",
    member: "Team Member",
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "border-pastel-rose-border bg-pastel-rose-bg text-pastel-rose-ink";
      case "high":
        return "border-pastel-peach-border bg-pastel-peach-bg text-pastel-peach-ink";
      case "medium":
        return "border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink";
      default:
        return "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink";
    }
  };

  const getLeadStageBadge = (status: LeadStatus) => {
    switch (status) {
      case "won":
        return "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink";
      case "negotiation":
        return "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink";
      case "proposal_sent":
        return "border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink";
      case "contacted":
        return "border-pastel-amber-border bg-pastel-amber-bg text-pastel-amber-ink";
      case "lost":
        return "border-pastel-rose-border bg-pastel-rose-bg text-pastel-rose-ink";
      default:
        return "border-hairline bg-surface text-ink-2";
    }
  };

  const outreachStats = calculateOutreachStats(outreachLeads);
  const issueOutreachCount = outreachLeads.filter(
    (l) => l.status === "Skipped" || l.status === "Error"
  ).length;
  const visibleOutreach = outreachLeads
    .filter((l) => {
      if (outreachFilter === "all") return true;
      if (outreachFilter === "issues") return l.status === "Skipped" || l.status === "Error";
      return l.status === outreachFilter;
    })
    .slice(0, 6);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="flex items-end justify-between border-b border-hairline pb-5">
          <div className="space-y-2">
            <div className="h-6 w-56 rounded bg-surface-subtle" />
            <div className="h-3.5 w-80 rounded bg-surface-subtle" />
          </div>
          <div className="h-9 w-28 rounded-lg bg-surface-subtle" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-hairline divide-x divide-hairline">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-4 space-y-2">
              <div className="h-3 w-20 rounded bg-surface-subtle" />
              <div className="h-7 w-16 rounded bg-surface-subtle" />
            </div>
          ))}
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 w-full rounded bg-surface-subtle" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Editorial Greeting & Quick Actions */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              Welcome back, {teamMember?.name || user?.displayName || "Team Member"}
            </h1>
            <span className="nf-badge border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink">
              {roleTitles[role] || role}
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-2">
            Live queue across deliverables, pipeline deals, and daily outreach.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/tasks" className="nf-btn-secondary">
            <Kanban className="h-3.5 w-3.5" />
            <span>Task Board</span>
          </Link>
          {isSalesOrLeadManager && (
            <Link href="/growth" className="nf-btn-primary">
              <Briefcase className="h-3.5 w-3.5" />
              <span>Growth Hub</span>
            </Link>
          )}
        </div>
      </section>

      {/* Architectural Hairline Telemetry Strip (Zero boxes, tabular figures) */}
      <section
        aria-label="Workspace telemetry"
        className="grid grid-cols-2 lg:grid-cols-4 border-y border-hairline divide-y sm:divide-y-0 sm:divide-x divide-hairline"
      >
        <div className="py-4 pr-4">
          <p className="text-xs text-ink-muted">Assigned Tasks</p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
            {myAssignedCount}
          </p>
          <p className="mt-1 text-[11px] text-ink-2 tabular-nums">
            {myInProgressCount} in active flow
          </p>
        </div>

        <div className="py-4 sm:px-5">
          <p className="text-xs text-ink-muted">Completed</p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-pastel-mint-ink tabular-nums">
            {myCompletedCount}
          </p>
          <p className="mt-1 text-[11px] text-ink-2 tabular-nums">
            {myAssignedCount > 0 ? Math.round((myCompletedCount / myAssignedCount) * 100) : 0}% done
          </p>
        </div>

        {isSalesOrLeadManager ? (
          <>
            <div className="py-4 lg:px-5">
              <p className="text-xs text-ink-muted">Pipeline Value</p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
                ${pipelineValue.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-ink-2 tabular-nums">
                {interestedCount} active quotes
              </p>
            </div>

            <div className="py-4 pl-4 lg:pl-5">
              <p className="text-xs text-ink-muted">Won Revenue</p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-pastel-lavender-ink tabular-nums">
                ${wonRevenue.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-ink-2 tabular-nums">
                {conversionRate}% win ratio
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="py-4 lg:px-5">
              <p className="text-xs text-ink-muted">Total Studio Tasks</p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
                {tasks.length}
              </p>
              <p className="mt-1 text-[11px] text-ink-2 tabular-nums">
                All workspace columns
              </p>
            </div>

            <div className="py-4 pl-4 lg:pl-5">
              <p className="text-xs text-ink-muted">Workspace Role</p>
              <p className="mt-1 text-lg font-semibold tracking-tight text-ink">
                {roleTitles[role] || role}
              </p>
              <p className="mt-1 text-[11px] text-ink-2">RBAC synchronized</p>
            </div>
          </>
        )}
      </section>

      {/* Section 1: Deliverables Queue (Flat hairline table) */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold tracking-tight text-ink">
              Deliverables Queue
            </h2>
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              {displayTasks.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTaskViewScope("assigned")}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  taskViewScope === "assigned"
                    ? "bg-surface-elevated text-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                Assigned to me
              </button>
              <button
                type="button"
                onClick={() => setTaskViewScope("all")}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  taskViewScope === "all"
                    ? "bg-surface-elevated text-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                All tasks
              </button>
            </div>

            <select
              aria-label="Filter tasks by status"
              value={taskFilter}
              onChange={(e) => setTaskFilter(e.target.value as "all" | TaskStatus)}
              className="nf-input w-auto py-1.5 text-xs"
            >
              <option value="all">All statuses</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="done">Completed</option>
            </select>

            <Link
              href="/tasks"
              className="inline-flex items-center gap-1 text-xs font-medium text-pastel-lavender-ink hover:underline whitespace-nowrap"
            >
              <span>Open board</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {displayTasks.length === 0 ? (
          <div className="border-y border-hairline py-8 text-center">
            <CheckCircle2 className="mx-auto h-6 w-6 text-pastel-mint-ink" />
            <p className="mt-2 text-xs font-medium text-ink">No matching tasks</p>
            <p className="mt-0.5 text-xs text-ink-muted">
              {taskViewScope === "assigned"
                ? "Nothing queued for you under this filter."
                : "Create or assign tasks on the board."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="nf-table">
              <thead>
                <tr>
                  <th>Deliverable</th>
                  <th>Priority</th>
                  <th>Assignees</th>
                  <th>Due date</th>
                  <th className="text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {displayTasks.slice(0, 8).map((task) => {
                  const assignees = getTaskAssignees(task);
                  const assigneeLabel =
                    assignees.length === 0
                      ? "Unassigned"
                      : assignees.length === 1
                      ? assignees[0].name
                      : `${assignees[0].name} +${assignees.length - 1}`;

                  return (
                    <tr key={task.id}>
                      <td className="max-w-xs">
                        <p className="font-medium text-ink truncate">{task.title}</p>
                        {task.description && (
                          <p className="text-[11px] text-ink-muted truncate">{task.description}</p>
                        )}
                      </td>
                      <td>
                        <span className={`nf-badge ${getPriorityBadge(task.priority)} capitalize`}>
                          {task.priority}
                        </span>
                      </td>
                      <td className="text-ink-2">{assigneeLabel}</td>
                      <td className="font-mono text-[11px] text-ink-muted whitespace-nowrap">
                        {task.due_date ? (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(task.due_date).toLocaleDateString()}
                          </span>
                        ) : (
                          "No date"
                        )}
                      </td>
                      <td className="text-right">
                        <select
                          aria-label={`Status for ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            handleUpdateTaskStatus(task.id, e.target.value as TaskStatus)
                          }
                          className="rounded-md border border-hairline bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink focus:border-[var(--focus-ring)] focus:outline-none"
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="review">In Review</option>
                          <option value="done">Completed</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 2: Sales Pipeline & Cold Outreach (only for authorized CRM roles) */}
      {isSalesOrLeadManager && (
        <div className="grid grid-cols-1 gap-10 border-t border-hairline pt-8 lg:grid-cols-12">
          {/* Pipeline Deals Column */}
          <section className="space-y-4 lg:col-span-7 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-semibold tracking-tight text-ink">
                  Sales Pipeline
                </h2>
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  {totalLeadsCount}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setLeadViewScope("assigned")}
                    className={`rounded-md px-2 py-1 font-medium transition-colors ${
                      leadViewScope === "assigned"
                        ? "bg-surface-elevated text-ink"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    Mine
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeadViewScope("all")}
                    className={`rounded-md px-2 py-1 font-medium transition-colors ${
                      leadViewScope === "all"
                        ? "bg-surface-elevated text-ink"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    Agency
                  </button>
                </div>

                <Link
                  href="/growth?tab=crm"
                  className="inline-flex items-center gap-1 text-xs font-medium text-pastel-sky-ink hover:underline whitespace-nowrap"
                >
                  <span>Full board</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Stage proportions track (pure data bar, zero transition-all) */}
            {totalLeadsCount > 0 && (
              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-surface">
                {contactedCount > 0 && (
                  <div
                    style={{ width: `${(contactedCount / totalLeadsCount) * 100}%` }}
                    className="bg-pastel-amber-ink"
                    title={`Contacted: ${contactedCount}`}
                  />
                )}
                {interestedCount > 0 && (
                  <div
                    style={{ width: `${(interestedCount / totalLeadsCount) * 100}%` }}
                    className="bg-pastel-sky-ink"
                    title={`Interested: ${interestedCount}`}
                  />
                )}
                {wonCount > 0 && (
                  <div
                    style={{ width: `${(wonCount / totalLeadsCount) * 100}%` }}
                    className="bg-pastel-mint-ink"
                    title={`Won: ${wonCount}`}
                  />
                )}
                {lostCount > 0 && (
                  <div
                    style={{ width: `${(lostCount / totalLeadsCount) * 100}%` }}
                    className="bg-pastel-rose-ink"
                    title={`Lost: ${lostCount}`}
                  />
                )}
              </div>
            )}

            {/* Stage Filter Chips */}
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "all", label: `All (${totalLeadsCount})` },
                { key: "contacted", label: `Contacted (${contactedCount})` },
                { key: "interested", label: `Interested (${interestedCount})` },
                { key: "won", label: `Won (${wonCount})` },
                { key: "not_interested", label: `Lost (${lostCount})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setLeadStageFilter(tab.key)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    leadStageFilter === tab.key
                      ? "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink"
                      : "border-hairline bg-surface-elevated text-ink-2 hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {displayLeads.length === 0 ? (
              <p className="border-y border-hairline py-6 text-center text-xs text-ink-muted">
                No deals match this stage filter.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="nf-table">
                  <thead>
                    <tr>
                      <th>Company</th>
                      <th>Value</th>
                      <th className="text-right">Stage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayLeads.slice(0, 6).map((lead) => (
                      <tr key={lead.id}>
                        <td>
                          <p className="font-medium text-ink">{lead.company_name}</p>
                          <p className="text-[11px] text-ink-muted">{lead.contact_person}</p>
                        </td>
                        <td className="font-mono text-xs text-ink tabular-nums">
                          ${Number(lead.value || 0).toLocaleString()}
                        </td>
                        <td className="text-right">
                          <select
                            aria-label={`Stage for ${lead.company_name}`}
                            value={lead.status}
                            onChange={(e) =>
                              handleUpdateLeadStatus(lead.id, e.target.value as LeadStatus)
                            }
                            className={`rounded-md border px-2 py-1 text-xs font-medium focus:outline-none ${getLeadStageBadge(
                              lead.status
                            )}`}
                          >
                            <option value="new">New Lead</option>
                            <option value="contacted">Contacted</option>
                            <option value="proposal_sent">Proposal Sent</option>
                            <option value="negotiation">Negotiation</option>
                            <option value="won">Won</option>
                            <option value="lost">Lost</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Outreach Log Column */}
          <section className="space-y-4 lg:col-span-5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold tracking-tight text-ink">
                  Outreach Log
                </h2>
                <span className="text-xs text-ink-muted tabular-nums">
                  {outreachStats.todaySent} sent today
                </span>
              </div>

              <Link
                href="/growth?tab=outreach"
                className="inline-flex items-center gap-1 text-xs font-medium text-pastel-mint-ink hover:underline whitespace-nowrap"
              >
                <span>Open outreach</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-3 border-y border-hairline divide-x divide-hairline text-center">
              <div className="py-2.5 px-2">
                <p className="text-[11px] text-ink-muted">Streak (days)</p>
                <p className="font-mono text-sm font-semibold text-ink tabular-nums">
                  {outreachStats.streakDays}
                </p>
              </div>
              <div className="py-2.5 px-2">
                <p className="text-[11px] text-ink-muted">Total Sent</p>
                <p className="font-mono text-sm font-semibold text-pastel-mint-ink tabular-nums">
                  {outreachStats.totalSent}
                </p>
              </div>
              <div className="py-2.5 px-2">
                <p className="text-[11px] text-ink-muted">Skipped / Err</p>
                <p className="font-mono text-sm font-semibold text-pastel-amber-ink tabular-nums">
                  {issueOutreachCount}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "Sent", label: "Sent" },
                  { id: "Pending", label: "Pending" },
                  { id: "issues", label: "Issues" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOutreachFilter(tab.id)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    outreachFilter === tab.id
                      ? "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink"
                      : "border-hairline bg-surface-elevated text-ink-2 hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {visibleOutreach.length === 0 ? (
              <div className="border-y border-hairline py-6 text-center text-xs text-ink-muted">
                <MessageSquare className="mx-auto h-5 w-5 text-ink-muted mb-1.5" />
                No outreach activity recorded under this filter.
              </div>
            ) : (
              <div className="divide-y divide-hairline border-t border-hairline">
                {visibleOutreach.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink truncate">
                        {item.businessName}
                      </p>
                      <p className="font-mono text-[11px] text-ink-muted truncate">
                        {item.phoneNumber}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`nf-badge ${
                          item.status === "Sent"
                            ? "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink"
                            : item.status === "Error"
                            ? "border-pastel-rose-border bg-pastel-rose-bg text-pastel-rose-ink"
                            : item.status === "Skipped"
                            ? "border-pastel-amber-border bg-pastel-amber-bg text-pastel-amber-ink"
                            : "border-hairline bg-surface text-ink-2"
                        }`}
                      >
                        {item.status}
                      </span>
                      <p className="mt-1 font-mono text-[10px] text-ink-muted">
                        {formatOutreachDateShort(item.sentAt || item.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
