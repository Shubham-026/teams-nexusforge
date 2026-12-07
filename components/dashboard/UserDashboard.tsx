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
} from "@/lib/supabase";
import { Task, CRMLead, TaskStatus, LeadStatus, UserRole } from "@/lib/types";
import { getTaskAssigneeIds, getTaskAssignees } from "@/lib/taskUtils";
import {
  Kanban,
  Briefcase,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  Users,
  Target,
  ArrowRight,
  ExternalLink,
  Calendar,
  IndianRupee,
  Phone,
  Mail,
  FileText,
  Shield,
  Sparkles,
  ChevronRight,
  Check,
  XCircle,
  Loader2,
} from "lucide-react";

export const UserDashboard: React.FC = () => {
  const { user, teamMember, role, isAdmin, isCEO, isSales, isLead } = useAuth();
  const { success, error: toastError } = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [leads, setLeads] = useState<CRMLead[]>([]);
  const [loading, setLoading] = useState(true);

  // Task Filter State
  const [taskFilter, setTaskFilter] = useState<"all" | TaskStatus>("all");
  const [taskViewScope, setTaskViewScope] = useState<"assigned" | "all">("assigned");

  // Lead Filter State
  const [leadStageFilter, setLeadStageFilter] = useState<string>("all");
  const [leadViewScope, setLeadViewScope] = useState<"assigned" | "all">(
    isAdmin || isCEO ? "all" : "assigned"
  );

  const isSalesOrLeadManager = isSales || isLead || isAdmin || isCEO;

  const fetchData = async () => {
    try {
      setLoading(true);
      const [fetchedTasks, fetchedLeads] = await Promise.all([
        getTasks().catch(() => []),
        isSalesOrLeadManager ? getCRMLeads().catch(() => []) : Promise.resolve([]),
      ]);
      setTasks(fetchedTasks);
      setLeads(fetchedLeads);
    } catch (err: any) {
      console.warn("Error fetching dashboard telemetry:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user, isSalesOrLeadManager]);

  // Handle Quick Task Status Update
  const handleUpdateTaskStatus = async (taskId: string, newStatus: TaskStatus) => {
    try {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
      );
      await updateTaskStatus(taskId, newStatus);
      success("Task Updated", `Task moved to ${newStatus.replace("_", " ")}`);
    } catch (err: any) {
      toastError("Update Failed", err?.message || "Failed to update task status");
      fetchData();
    }
  };

  // Handle Quick CRM Lead Status Update
  const handleUpdateLeadStatus = async (leadId: string, newStatus: LeadStatus) => {
    try {
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l))
      );
      await updateCRMLeadStatus(leadId, newStatus);
      success("Lead Updated", `Lead status updated to ${newStatus.replace("_", " ")}`);
    } catch (err: any) {
      toastError("Update Failed", err?.message || "Failed to update lead status");
      fetchData();
    }
  };

  // Filter Tasks assigned to logged-in user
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
    if (
      ids.some(
        (id) => id === currentUserId || (teamMember?.id && id === teamMember.id)
      )
    ) {
      return true;
    }
    const members = getTaskAssignees(task);
    if (
      currentUserEmail &&
      members.some((m) => m.email?.toLowerCase() === currentUserEmail)
    ) {
      return true;
    }
    return isAssignedToMe(task.assigned_to, task.assigned_member?.email);
  };

  // Filtered Tasks
  const relevantTasks = taskViewScope === "assigned"
    ? tasks.filter((t) => isTaskAssignedToMe(t))
    : tasks;

  const displayTasks = relevantTasks.filter((t) => {
    if (taskFilter === "all") return true;
    return t.status === taskFilter;
  });

  // Task Counts
  const myAssignedCount = tasks.filter((t) => isTaskAssignedToMe(t)).length;

  const myTodoCount = tasks.filter(
    (t) => isTaskAssignedToMe(t) && t.status === "todo"
  ).length;

  const myInProgressCount = tasks.filter(
    (t) =>
      isTaskAssignedToMe(t) &&
      (t.status === "in_progress" || t.status === "review")
  ).length;

  const myCompletedCount = tasks.filter(
    (t) => isTaskAssignedToMe(t) && t.status === "done"
  ).length;

  // Filtered Leads
  const relevantLeads = leadViewScope === "assigned"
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

  // Outreach & CRM Metrics
  const totalLeadsCount = relevantLeads.length;
  const contactedCount = relevantLeads.filter((l) => l.status === "contacted").length;
  const interestedCount = relevantLeads.filter(
    (l) => l.status === "proposal_sent" || l.status === "negotiation"
  ).length;
  const wonCount = relevantLeads.filter((l) => l.status === "won").length;
  const lostCount = relevantLeads.filter((l) => l.status === "lost").length;

  // Conversion calculations
  const totalClosed = wonCount + lostCount;
  const conversionRate = totalClosed > 0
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
    ceo: "CEO (Executive)",
    sales_manager: "Sales Manager",
    lead_manager: "Lead Manager",
    member: "Team Member",
  };

  const roleBadgeStyles: Record<UserRole, string> = {
<<<<<<< HEAD
    admin: "bg-pastel-lavender-100 dark:bg-pastel-lavender-950/60 text-pastel-lavender-600 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-800/60",
    ceo: "bg-pastel-peach-100 dark:bg-pastel-peach-950/60 text-pastel-peach-600 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-800/60",
    sales_manager: "bg-pastel-sky-100 dark:bg-pastel-sky-950/60 text-pastel-sky-600 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-800/60",
    lead_manager: "bg-pastel-mint-100 dark:bg-pastel-mint-950/60 text-pastel-mint-600 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-800/60",
    member: "bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 border-slate-200 dark:border-neutral-700",
=======
    admin: "bg-pastel-lavender-100 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-400/30",
    ceo: "bg-pastel-peach-100 dark:bg-pastel-peach-500/15 text-pastel-peach-500 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-400/30",
    sales_manager: "bg-pastel-sky-100 dark:bg-pastel-sky-500/15 text-pastel-sky-500 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-400/30",
    lead_manager: "bg-pastel-mint-100 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-400/30",
    member: "bg-slate-100 dark:bg-carbon-800 text-slate-600 dark:text-carbon-300 border-slate-200 dark:border-carbon-700",
>>>>>>> main
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "urgent":
<<<<<<< HEAD
        return "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50";
      case "high":
        return "bg-pastel-peach-100 dark:bg-pastel-peach-950/50 text-pastel-peach-600 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-800/50";
      case "medium":
        return "bg-pastel-sky-100 dark:bg-pastel-sky-950/50 text-pastel-sky-600 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-800/50";
      default:
        return "bg-pastel-mint-100 dark:bg-pastel-mint-950/50 text-pastel-mint-600 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-800/50";
=======
        return "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-400/30";
      case "high":
        return "bg-pastel-peach-100 dark:bg-pastel-peach-500/15 text-pastel-peach-500 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-400/30";
      case "medium":
        return "bg-pastel-sky-100 dark:bg-pastel-sky-500/15 text-pastel-sky-500 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-400/30";
      default:
        return "bg-pastel-mint-100 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-400/30";
>>>>>>> main
    }
  };

  const getLeadStageBadge = (status: LeadStatus) => {
    switch (status) {
      case "won":
        return {
          label: "Converted (Won)",
<<<<<<< HEAD
          className: "bg-pastel-mint-100 dark:bg-pastel-mint-950/50 text-pastel-mint-600 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-800/50",
=======
          className: "bg-pastel-mint-100 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-400/30",
>>>>>>> main
        };
      case "negotiation":
        return {
          label: "In Negotiation",
<<<<<<< HEAD
          className: "bg-pastel-lavender-100 dark:bg-pastel-lavender-950/50 text-pastel-lavender-600 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-800/50",
=======
          className: "bg-pastel-lavender-100 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-400/30",
>>>>>>> main
        };
      case "proposal_sent":
        return {
          label: "Interested (Proposal)",
<<<<<<< HEAD
          className: "bg-pastel-sky-100 dark:bg-pastel-sky-950/50 text-pastel-sky-600 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-800/50",
=======
          className: "bg-pastel-sky-100 dark:bg-pastel-sky-500/15 text-pastel-sky-500 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-400/30",
>>>>>>> main
        };
      case "contacted":
        return {
          label: "Outreach Sent",
<<<<<<< HEAD
          className: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50",
=======
          className: "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-400/30",
>>>>>>> main
        };
      case "lost":
        return {
          label: "Not Interested",
<<<<<<< HEAD
          className: "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50",
=======
          className: "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-400/30",
>>>>>>> main
        };
      default:
        return {
          label: "New Lead",
<<<<<<< HEAD
          className: "bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 border-slate-200 dark:border-neutral-700",
=======
          className: "bg-slate-100 dark:bg-carbon-800 text-slate-600 dark:text-carbon-300 border-slate-200 dark:border-carbon-700",
>>>>>>> main
        };
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] w-full flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-pastel-lavender-500" />
<<<<<<< HEAD
        <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">
=======
        <p className="text-xs font-medium text-slate-500 dark:text-carbon-400">
>>>>>>> main
          Loading personalized agency dashboard...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Welcome & Operational Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
<<<<<<< HEAD
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
=======
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-carbon-100">
>>>>>>> main
              Welcome back, {teamMember?.name || user?.displayName || "Team Member"}
            </h1>
            <span
              className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
                roleBadgeStyles[role] || roleBadgeStyles.member
              }`}
            >
              {roleTitles[role] || "Member"}
            </span>
          </div>
<<<<<<< HEAD
          <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">
=======
          <p className="mt-1 text-xs text-slate-500 dark:text-carbon-400">
>>>>>>> main
            Personalized dashboard tracking your assigned deliverables, outreach pipeline, and conversion performance.
          </p>
        </div>

        {/* Quick Route Shortcuts */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/tasks"
<<<<<<< HEAD
            className="flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-neutral-200 shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-slate-50 dark:hover:bg-neutral-700 active:scale-95"
=======
            className="flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-carbon-200 shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-slate-50 dark:hover:bg-carbon-800 active:scale-95"
>>>>>>> main
          >
            <Kanban className="h-3.5 w-3.5 text-pastel-lavender-500 dark:text-pastel-lavender-300" />
            <span>Task Board</span>
          </Link>
          {isSalesOrLeadManager && (
            <Link
              href="/crm"
<<<<<<< HEAD
              className="flex items-center gap-1.5 rounded-md border border-pastel-sky-200 dark:border-pastel-sky-800/50 bg-pastel-sky-50 dark:bg-pastel-sky-950/40 px-3 py-1.5 text-xs font-semibold text-pastel-sky-600 dark:text-pastel-sky-300 shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-sky-100 dark:hover:bg-pastel-sky-900/50 active:scale-95"
=======
              className="flex items-center gap-1.5 rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 px-3 py-1.5 text-xs font-semibold text-pastel-sky-500 dark:text-pastel-sky-300 shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-sky-100 dark:hover:bg-pastel-sky-500/25 active:scale-95"
>>>>>>> main
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Sales CRM</span>
            </Link>
          )}
        </div>
      </div>

      {/* 2. Key Telemetry Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4">
        {/* Metric 1: My Active Tasks */}
<<<<<<< HEAD
        <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.01] hover:shadow-soft-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">Assigned Tasks</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/50 text-pastel-lavender-500">
=======
        <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.01] hover:shadow-soft-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-carbon-400">Assigned Tasks</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300">
>>>>>>> main
              <Kanban className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
<<<<<<< HEAD
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{myAssignedCount}</span>
            <span className="text-[11px] text-slate-400 dark:text-neutral-500">deliverables</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-neutral-400">
            <span className="font-semibold text-amber-600 dark:text-amber-400">{myInProgressCount} In Progress</span>
            <span>•</span>
            <span className="font-semibold text-pastel-mint-600 dark:text-pastel-mint-400">{myCompletedCount} Done</span>
=======
            <span className="text-2xl font-bold text-slate-900 dark:text-carbon-100">{myAssignedCount}</span>
            <span className="text-[11px] text-slate-400 dark:text-carbon-500">deliverables</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-carbon-400">
            <span className="font-semibold text-amber-600 dark:text-amber-400">{myInProgressCount} In Progress</span>
            <span>•</span>
            <span className="font-semibold text-pastel-mint-500 dark:text-pastel-mint-300">{myCompletedCount} Done</span>
>>>>>>> main
          </div>
        </div>

        {/* Metric 2: To Do / Immediate Attention */}
<<<<<<< HEAD
        <div className="rounded-lg border border-pastel-peach-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.01] hover:shadow-soft-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">To Do Queue</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-50 dark:bg-pastel-peach-950/50 text-pastel-peach-500">
=======
        <div className="rounded-lg border border-pastel-peach-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.01] hover:shadow-soft-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-carbon-400">To Do Queue</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-peach-200 dark:border-pastel-peach-400/30 bg-pastel-peach-50 dark:bg-pastel-peach-500/15 text-pastel-peach-500 dark:text-pastel-peach-300">
>>>>>>> main
              <Clock className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
<<<<<<< HEAD
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{myTodoCount}</span>
            <span className="text-[11px] text-slate-400 dark:text-neutral-500">pending</span>
          </div>
          <p className="mt-1 text-[10px] text-slate-400 dark:text-neutral-500">Ready to be started</p>
=======
            <span className="text-2xl font-bold text-slate-900 dark:text-carbon-100">{myTodoCount}</span>
            <span className="text-[11px] text-slate-400 dark:text-carbon-500">pending</span>
          </div>
          <p className="mt-1 text-[10px] text-slate-400 dark:text-carbon-500">Ready to be started</p>
>>>>>>> main
        </div>

        {/* Metric 3: Outreach & Pipeline (Sales / Lead Manager Only, or fallback) */}
        {isSalesOrLeadManager ? (
          <>
<<<<<<< HEAD
            <div className="rounded-lg border border-pastel-sky-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.01] hover:shadow-soft-md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
                  {leadViewScope === "assigned" ? "My Outreach" : "Agency Outreach"}
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-sky-200 dark:border-pastel-sky-800/50 bg-pastel-sky-50 dark:bg-pastel-sky-950/50 text-pastel-sky-500">
=======
            <div className="rounded-lg border border-pastel-sky-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.01] hover:shadow-soft-md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-carbon-400">
                  {leadViewScope === "assigned" ? "My Outreach" : "Agency Outreach"}
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 text-pastel-sky-500 dark:text-pastel-sky-300">
>>>>>>> main
                  <Target className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
<<<<<<< HEAD
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{totalLeadsCount}</span>
                <span className="text-[11px] text-slate-400 dark:text-neutral-500">prospects</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-neutral-400">
                <span className="font-semibold text-pastel-sky-600 dark:text-pastel-sky-400">{interestedCount} Interested</span>
                <span>•</span>
                <span className="font-semibold text-pastel-mint-600 dark:text-pastel-mint-400">{wonCount} Won</span>
=======
                <span className="text-2xl font-bold text-slate-900 dark:text-carbon-100">{totalLeadsCount}</span>
                <span className="text-[11px] text-slate-400 dark:text-carbon-500">prospects</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-carbon-400">
                <span className="font-semibold text-pastel-sky-500 dark:text-pastel-sky-300">{interestedCount} Interested</span>
                <span>•</span>
                <span className="font-semibold text-pastel-mint-500 dark:text-pastel-mint-300">{wonCount} Won</span>
>>>>>>> main
              </div>
            </div>

            {/* Metric 4: Conversion Ratio */}
<<<<<<< HEAD
            <div className="rounded-lg border border-pastel-mint-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.01] hover:shadow-soft-md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">Conversion Ratio</span>
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-mint-200 dark:border-pastel-mint-800/50 bg-pastel-mint-50 dark:bg-pastel-mint-950/50 text-pastel-mint-500">
=======
            <div className="rounded-lg border border-pastel-mint-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.01] hover:shadow-soft-md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-carbon-400">Conversion Ratio</span>
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300">
>>>>>>> main
                  <TrendingUp className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
<<<<<<< HEAD
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{conversionRate}%</span>
                <span className="text-[11px] font-medium text-pastel-mint-600 dark:text-pastel-mint-400">win rate</span>
              </div>
              <p className="mt-1 text-[10px] text-slate-400 dark:text-neutral-500">
=======
                <span className="text-2xl font-bold text-slate-900 dark:text-carbon-100">{conversionRate}%</span>
                <span className="text-[11px] font-medium text-pastel-mint-500 dark:text-pastel-mint-300">win rate</span>
              </div>
              <p className="mt-1 text-[10px] text-slate-400 dark:text-carbon-500">
>>>>>>> main
                {wonCount} won of {totalClosed || totalLeadsCount} closed deals
              </p>
            </div>
          </>
        ) : (
          <>
            {/* General Member Accomplishments */}
<<<<<<< HEAD
            <div className="rounded-lg border border-pastel-mint-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.01] hover:shadow-soft-md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">Completed</span>
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-mint-200 dark:border-pastel-mint-800/50 bg-pastel-mint-50 dark:bg-pastel-mint-950/50 text-pastel-mint-500">
=======
            <div className="rounded-lg border border-pastel-mint-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.01] hover:shadow-soft-md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-carbon-400">Completed</span>
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300">
>>>>>>> main
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
<<<<<<< HEAD
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{myCompletedCount}</span>
                <span className="text-[11px] text-slate-400 dark:text-neutral-500">delivered</span>
              </div>
              <p className="mt-1 text-[10px] text-pastel-mint-600 dark:text-pastel-mint-400 font-medium">Quality verified</p>
            </div>

            {/* Operational Domain */}
            <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.01] hover:shadow-soft-md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">Agency Workspace</span>
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/50 text-pastel-lavender-500">
                  <Shield className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-2 font-mono text-xs font-semibold text-slate-800 dark:text-neutral-200">
                teams.nexusforgeagency.in
              </p>
              <p className="mt-1 text-[10px] text-slate-400 dark:text-neutral-500">Authenticated Member</p>
=======
                <span className="text-2xl font-bold text-slate-900 dark:text-carbon-100">{myCompletedCount}</span>
                <span className="text-[11px] text-slate-400 dark:text-carbon-500">delivered</span>
              </div>
              <p className="mt-1 text-[10px] text-pastel-mint-500 dark:text-pastel-mint-300 font-medium">Quality verified</p>
            </div>

            {/* Operational Domain */}
            <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.01] hover:shadow-soft-md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-carbon-400">Agency Workspace</span>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300">
                  <Shield className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-2 font-mono text-xs font-semibold text-slate-800 dark:text-carbon-100 truncate">
                teams.nexusforgeagency.in
              </p>
              <p className="mt-1 text-[10px] text-slate-400 dark:text-carbon-500">Authenticated Member</p>
>>>>>>> main
            </div>
          </>
        )}
      </div>

      {/* 3. SALES / LEAD MANAGER OUTREACH & CONVERSION SECTION */}
      {isSalesOrLeadManager && (
<<<<<<< HEAD
        <div className="space-y-4 rounded-lg border border-pastel-sky-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-soft-sm">
          {/* Section Header with View Scope Toggle */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-neutral-800 pb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-sky-200 dark:border-pastel-sky-800/50 bg-pastel-sky-50 dark:bg-pastel-sky-950/50 text-pastel-sky-500 shadow-soft-sm">
                <Briefcase className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Sales Outreach & Client Conversion Analytics
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400">
=======
        <div className="space-y-4 rounded-lg border border-pastel-sky-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-6 shadow-soft-sm">
          {/* Section Header with View Scope Toggle */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-carbon-800 pb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 text-pastel-sky-500 dark:text-pastel-sky-300 shadow-soft-sm">
                <Briefcase className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-carbon-100">
                  Sales Outreach & Client Conversion Analytics
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-carbon-400">
>>>>>>> main
                  Track client interest levels, outreach stages, and closing ratios.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(isAdmin || isCEO) && (
<<<<<<< HEAD
                <div className="flex items-center rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 p-0.5 text-xs">
=======
                <div className="flex items-center rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 p-0.5 text-xs">
>>>>>>> main
                  <button
                    onClick={() => setLeadViewScope("assigned")}
                    className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-all ${
                      leadViewScope === "assigned"
<<<<<<< HEAD
                        ? "bg-white dark:bg-neutral-700 text-slate-800 dark:text-white shadow-soft-sm"
                        : "text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-white"
=======
                        ? "bg-white dark:bg-carbon-700 text-slate-800 dark:text-carbon-100 shadow-soft-sm"
                        : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-100"
>>>>>>> main
                    }`}
                  >
                    My Leads
                  </button>
                  <button
                    onClick={() => setLeadViewScope("all")}
                    className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-all ${
                      leadViewScope === "all"
<<<<<<< HEAD
                        ? "bg-white dark:bg-neutral-700 text-slate-800 dark:text-white shadow-soft-sm"
                        : "text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-white"
=======
                        ? "bg-white dark:bg-carbon-700 text-slate-800 dark:text-carbon-100 shadow-soft-sm"
                        : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-100"
>>>>>>> main
                    }`}
                  >
                    Agency Wide
                  </button>
                </div>
              )}

              <Link
                href="/crm"
<<<<<<< HEAD
                className="flex items-center gap-1 rounded-md border border-pastel-sky-200 dark:border-pastel-sky-800/50 bg-pastel-sky-50 dark:bg-pastel-sky-950/40 px-2.5 py-1 text-xs font-semibold text-pastel-sky-600 dark:text-pastel-sky-300 hover:bg-pastel-sky-100 dark:hover:bg-pastel-sky-900/50 transition-all"
=======
                className="flex items-center gap-1 rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 px-2.5 py-1 text-xs font-semibold text-pastel-sky-500 dark:text-pastel-sky-300 hover:bg-pastel-sky-100 dark:hover:bg-pastel-sky-500/25 transition-all"
>>>>>>> main
              >
                <span>Full CRM Pipeline</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Client Stages & Outreach Conversion Bar */}
<<<<<<< HEAD
          <div className="rounded-md border border-slate-200/80 dark:border-neutral-800 bg-slate-50/60 dark:bg-neutral-800/40 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-3">
              <span className="text-xs font-bold text-slate-700 dark:text-neutral-200">
                Client Pipeline Stages Distribution
              </span>
              <div className="flex items-center gap-3 text-xs">
                <span className="text-slate-500 dark:text-neutral-400">
                  Active Pipeline Value:{" "}
                  <strong className="text-slate-800 dark:text-white font-mono font-semibold">
                    ₹{pipelineValue.toLocaleString()}
                  </strong>
                </span>
                <span className="text-slate-300 dark:text-neutral-700">|</span>
                <span className="text-pastel-mint-600 dark:text-pastel-mint-400 font-semibold">
=======
          <div className="rounded-md border border-slate-200/80 dark:border-carbon-800 bg-slate-50/60 dark:bg-carbon-950/60 p-3 sm:p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-3">
              <span className="text-xs font-bold text-slate-700 dark:text-carbon-200">
                Client Pipeline Stages Distribution
              </span>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="text-slate-500 dark:text-carbon-400">
                  Active Pipeline Value:{" "}
                  <strong className="text-slate-800 dark:text-carbon-100 font-mono font-semibold">
                    ₹{pipelineValue.toLocaleString()}
                  </strong>
                </span>
                <span className="hidden sm:inline text-slate-300 dark:text-carbon-700">|</span>
                <span className="text-pastel-mint-500 dark:text-pastel-mint-300 font-semibold">
>>>>>>> main
                  Won Revenue: ₹{wonRevenue.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Visual Multi-segment Progress Bar */}
<<<<<<< HEAD
            <div className="flex h-3 w-full overflow-hidden rounded-md bg-slate-200 dark:bg-neutral-700">
=======
            <div className="flex h-3 w-full overflow-hidden rounded-md bg-slate-200 dark:bg-carbon-800">
>>>>>>> main
              {totalLeadsCount > 0 ? (
                <>
                  <div
                    style={{ width: `${(contactedCount / totalLeadsCount) * 100}%` }}
                    className="bg-amber-400 transition-all"
                    title={`Contacted: ${contactedCount}`}
                  />
                  <div
                    style={{ width: `${(interestedCount / totalLeadsCount) * 100}%` }}
                    className="bg-pastel-sky-400 transition-all"
                    title={`Interested / In Proposal: ${interestedCount}`}
                  />
                  <div
                    style={{ width: `${(wonCount / totalLeadsCount) * 100}%` }}
                    className="bg-pastel-mint-400 transition-all"
                    title={`Converted / Won: ${wonCount}`}
                  />
                  <div
                    style={{ width: `${(lostCount / totalLeadsCount) * 100}%` }}
                    className="bg-rose-400 transition-all"
                    title={`Not Interested: ${lostCount}`}
                  />
                </>
              ) : (
<<<<<<< HEAD
                <div className="w-full bg-slate-200 dark:bg-neutral-700" />
=======
                <div className="w-full bg-slate-200 dark:bg-carbon-800" />
>>>>>>> main
              )}
            </div>

            {/* Interactive Stage Filters / Cards */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <button
                onClick={() => setLeadStageFilter("all")}
                className={`flex flex-col items-start rounded-md border p-2 text-left transition-all ${
                  leadStageFilter === "all"
<<<<<<< HEAD
                    ? "border-pastel-lavender-400 bg-white dark:bg-neutral-800 ring-1 ring-pastel-lavender-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800"
=======
                    ? "border-pastel-lavender-400 bg-white dark:bg-carbon-900 ring-1 ring-pastel-lavender-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 hover:bg-slate-50 dark:hover:bg-carbon-800"
>>>>>>> main
                }`}
              >
                <span className="text-[10px] font-semibold text-slate-400 dark:text-carbon-500 uppercase">
                  All Leads
                </span>
<<<<<<< HEAD
                <span className="text-sm font-bold text-slate-800 dark:text-white">{totalLeadsCount}</span>
=======
                <span className="text-sm font-bold text-slate-800 dark:text-carbon-100">{totalLeadsCount}</span>
>>>>>>> main
              </button>

              <button
                onClick={() => setLeadStageFilter("contacted")}
                className={`flex flex-col items-start rounded-md border p-2 text-left transition-all ${
                  leadStageFilter === "contacted"
<<<<<<< HEAD
                    ? "border-amber-400 bg-amber-50/50 dark:bg-amber-950/30 ring-1 ring-amber-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800"
                }`}
              >
                <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 uppercase">
                  Outreach Sent
                </span>
                <span className="text-sm font-bold text-amber-800 dark:text-amber-300">{contactedCount}</span>
=======
                    ? "border-amber-400 bg-amber-50/50 dark:bg-amber-500/15 ring-1 ring-amber-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 hover:bg-slate-50 dark:hover:bg-carbon-800"
                }`}
              >
                <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 uppercase">
                  Outreach Sent
                </span>
                <span className="text-sm font-bold text-amber-800 dark:text-amber-200">{contactedCount}</span>
>>>>>>> main
              </button>

              <button
                onClick={() => setLeadStageFilter("interested")}
                className={`flex flex-col items-start rounded-md border p-2 text-left transition-all ${
                  leadStageFilter === "interested"
<<<<<<< HEAD
                    ? "border-pastel-sky-400 bg-pastel-sky-50/50 dark:bg-pastel-sky-950/40 ring-1 ring-pastel-sky-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800"
                }`}
              >
                <span className="text-[10px] font-semibold text-pastel-sky-600 dark:text-pastel-sky-400 uppercase">
                  Interested / Proposal
                </span>
                <span className="text-sm font-bold text-pastel-sky-600 dark:text-pastel-sky-300">{interestedCount}</span>
=======
                    ? "border-pastel-sky-400 bg-pastel-sky-50/50 dark:bg-pastel-sky-500/15 ring-1 ring-pastel-sky-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 hover:bg-slate-50 dark:hover:bg-carbon-800"
                }`}
              >
                <span className="text-[10px] font-semibold text-pastel-sky-500 dark:text-pastel-sky-300 uppercase">
                  Interested / Proposal
                </span>
                <span className="text-sm font-bold text-pastel-sky-500 dark:text-pastel-sky-300">{interestedCount}</span>
>>>>>>> main
              </button>

              <button
                onClick={() => setLeadStageFilter("negotiation")}
                className={`flex flex-col items-start rounded-md border p-2 text-left transition-all ${
                  leadStageFilter === "negotiation"
<<<<<<< HEAD
                    ? "border-pastel-lavender-400 bg-pastel-lavender-50/50 dark:bg-pastel-lavender-950/40 ring-1 ring-pastel-lavender-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800"
                }`}
              >
                <span className="text-[10px] font-semibold text-pastel-lavender-600 dark:text-pastel-lavender-400 uppercase">
                  In Negotiation
                </span>
                <span className="text-sm font-bold text-pastel-lavender-600 dark:text-pastel-lavender-300">
=======
                    ? "border-pastel-lavender-400 bg-pastel-lavender-50/50 dark:bg-pastel-lavender-500/15 ring-1 ring-pastel-lavender-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 hover:bg-slate-50 dark:hover:bg-carbon-800"
                }`}
              >
                <span className="text-[10px] font-semibold text-pastel-lavender-500 dark:text-pastel-lavender-300 uppercase">
                  In Negotiation
                </span>
                <span className="text-sm font-bold text-pastel-lavender-500 dark:text-pastel-lavender-300">
>>>>>>> main
                  {relevantLeads.filter((l) => l.status === "negotiation").length}
                </span>
              </button>

              <button
                onClick={() => setLeadStageFilter("won")}
                className={`flex flex-col items-start rounded-md border p-2 text-left transition-all ${
                  leadStageFilter === "won"
<<<<<<< HEAD
                    ? "border-pastel-mint-400 bg-pastel-mint-50/50 dark:bg-pastel-mint-950/40 ring-1 ring-pastel-mint-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800"
                }`}
              >
                <span className="text-[10px] font-semibold text-pastel-mint-600 dark:text-pastel-mint-400 uppercase">
                  Converted (Won)
                </span>
                <span className="text-sm font-bold text-pastel-mint-600 dark:text-pastel-mint-300">{wonCount}</span>
=======
                    ? "border-pastel-mint-400 bg-pastel-mint-50/50 dark:bg-pastel-mint-500/15 ring-1 ring-pastel-mint-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 hover:bg-slate-50 dark:hover:bg-carbon-800"
                }`}
              >
                <span className="text-[10px] font-semibold text-pastel-mint-500 dark:text-pastel-mint-300 uppercase">
                  Converted (Won)
                </span>
                <span className="text-sm font-bold text-pastel-mint-500 dark:text-pastel-mint-300">{wonCount}</span>
>>>>>>> main
              </button>

              <button
                onClick={() => setLeadStageFilter("not_interested")}
                className={`flex flex-col items-start rounded-md border p-2 text-left transition-all ${
                  leadStageFilter === "not_interested"
<<<<<<< HEAD
                    ? "border-rose-400 bg-rose-50/50 dark:bg-rose-950/30 ring-1 ring-rose-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800"
                }`}
              >
                <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 uppercase">
                  Not Interested
                </span>
                <span className="text-sm font-bold text-rose-700 dark:text-rose-300">{lostCount}</span>
=======
                    ? "border-rose-400 bg-rose-50/50 dark:bg-rose-500/15 ring-1 ring-rose-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 hover:bg-slate-50 dark:hover:bg-carbon-800"
                }`}
              >
                <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-300 uppercase">
                  Not Interested
                </span>
                <span className="text-sm font-bold text-rose-700 dark:text-rose-200">{lostCount}</span>
>>>>>>> main
              </button>
            </div>
          </div>

<<<<<<< HEAD
          {/* Quick Lead Outreach & Stage Updater Table */}
          <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-neutral-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-neutral-800/70 border-b border-slate-200 dark:border-neutral-800 text-slate-500 dark:text-neutral-400 font-semibold uppercase text-[10px] tracking-wider">
=======
          {/* Quick Lead Outreach & Stage Updater: Mobile Cards */}
          <div className="md:hidden space-y-2.5">
            {displayLeads.length === 0 ? (
              <div className="rounded-md border border-slate-200 dark:border-carbon-800 p-6 text-center text-xs text-slate-400 dark:text-carbon-500">
                No client leads found matching this filter criteria.
              </div>
            ) : (
              displayLeads.slice(0, 6).map((lead) => {
                const stageBadge = getLeadStageBadge(lead.status);
                return (
                  <div
                    key={lead.id}
                    className="rounded-md border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-950/60 p-3.5 shadow-soft-sm space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-carbon-100 truncate">{lead.company_name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-carbon-400 truncate">
                          {lead.contact_person} • {lead.email}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold text-slate-800 dark:text-carbon-100">
                        ₹{Number(lead.value || 0).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-carbon-800 pt-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${stageBadge.className}`}
                        >
                          {stageBadge.label}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-carbon-400">
                          {lead.assigned_member?.name || "Unassigned"}
                        </span>
                      </div>

                      <select
                        value={lead.status}
                        onChange={(e) =>
                          handleUpdateLeadStatus(lead.id, e.target.value as LeadStatus)
                        }
                        className="rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-2 py-1.5 text-xs font-semibold text-slate-700 dark:text-carbon-200 shadow-soft-sm focus:border-pastel-sky-400 focus:outline-none"
                      >
                        <option value="new">New Inbound</option>
                        <option value="contacted">Outreach Sent</option>
                        <option value="proposal_sent">Interested (Proposal)</option>
                        <option value="negotiation">In Negotiation</option>
                        <option value="won">Converted (Won)</option>
                        <option value="lost">Not Interested</option>
                      </select>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Lead Outreach & Stage Updater Table (Desktop) */}
          <div className="hidden md:block overflow-x-auto rounded-md border border-slate-200 dark:border-carbon-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-carbon-800/70 border-b border-slate-200 dark:border-carbon-800 text-slate-500 dark:text-carbon-400 font-semibold uppercase text-[10px] tracking-wider">
>>>>>>> main
                <tr>
                  <th className="px-4 py-2.5">Company & Contact</th>
                  <th className="px-4 py-2.5">Deal Value</th>
                  <th className="px-4 py-2.5">Client Stage</th>
                  <th className="px-4 py-2.5">Assigned Manager</th>
                  <th className="px-4 py-2.5 text-right">Quick Stage Action</th>
                </tr>
              </thead>
<<<<<<< HEAD
              <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                {displayLeads.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400 dark:text-neutral-500">
=======
              <tbody className="divide-y divide-slate-100 dark:divide-carbon-800">
                {displayLeads.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400 dark:text-carbon-500">
>>>>>>> main
                      No client leads found matching this filter criteria.
                    </td>
                  </tr>
                ) : (
                  displayLeads.slice(0, 6).map((lead) => {
                    const stageBadge = getLeadStageBadge(lead.status);
                    return (
                      <tr
                        key={lead.id}
<<<<<<< HEAD
                        className="transition-colors hover:bg-slate-50/80 dark:hover:bg-neutral-800/40"
                      >
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-800 dark:text-neutral-100">{lead.company_name}</p>
                          <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                            {lead.contact_person} • {lead.email}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-800 dark:text-neutral-200">
=======
                        className="transition-colors hover:bg-slate-50/80 dark:hover:bg-carbon-800/50"
                      >
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-800 dark:text-carbon-100">{lead.company_name}</p>
                          <p className="text-[11px] text-slate-500 dark:text-carbon-400">
                            {lead.contact_person} • {lead.email}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-800 dark:text-carbon-100">
>>>>>>> main
                          ₹{Number(lead.value || 0).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${stageBadge.className}`}
                          >
                            {stageBadge.label}
                          </span>
                        </td>
<<<<<<< HEAD
                        <td className="px-4 py-3 text-[11px] text-slate-600 dark:text-neutral-300">
=======
                        <td className="px-4 py-3 text-[11px] text-slate-600 dark:text-carbon-300">
>>>>>>> main
                          {lead.assigned_member?.name || "Unassigned"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {/* Inline Stage Dropdown */}
                          <select
                            value={lead.status}
                            onChange={(e) =>
                              handleUpdateLeadStatus(lead.id, e.target.value as LeadStatus)
                            }
<<<<<<< HEAD
                            className="rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-neutral-200 shadow-soft-sm transition-all focus:border-pastel-sky-400 focus:outline-none"
=======
                            className="rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-carbon-200 shadow-soft-sm transition-all focus:border-pastel-sky-400 focus:outline-none"
>>>>>>> main
                          >
                            <option value="new">New Inbound</option>
                            <option value="contacted">Outreach Sent</option>
                            <option value="proposal_sent">Interested (Proposal)</option>
                            <option value="negotiation">In Negotiation</option>
                            <option value="won">Converted (Won)</option>
                            <option value="lost">Not Interested</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. MY ASSIGNED TASKS & DELIVERABLES (For Every User) */}
<<<<<<< HEAD
      <div className="space-y-4 rounded-lg border border-pastel-lavender-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-soft-sm">
        {/* Section Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-neutral-800 pb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/50 text-pastel-lavender-500 shadow-soft-sm">
              <Kanban className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
=======
      <div className="space-y-4 rounded-lg border border-pastel-lavender-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-6 shadow-soft-sm">
        {/* Section Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-carbon-800 pb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 shadow-soft-sm">
              <Kanban className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-carbon-100">
>>>>>>> main
                {taskViewScope === "assigned"
                  ? "My Assigned Deliverables"
                  : "Agency Deliverables"}
              </h2>
<<<<<<< HEAD
              <p className="text-[11px] text-slate-500 dark:text-neutral-400">
=======
              <p className="text-[11px] text-slate-500 dark:text-carbon-400">
>>>>>>> main
                Review deliverables assigned directly to your account and advance their completion status.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(isAdmin || isCEO) && (
<<<<<<< HEAD
              <div className="flex items-center rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 p-0.5 text-xs">
=======
              <div className="flex items-center rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 p-0.5 text-xs">
>>>>>>> main
                <button
                  onClick={() => setTaskViewScope("assigned")}
                  className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    taskViewScope === "assigned"
<<<<<<< HEAD
                      ? "bg-white dark:bg-neutral-700 text-slate-800 dark:text-white shadow-soft-sm"
                      : "text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-white"
=======
                      ? "bg-white dark:bg-carbon-700 text-slate-800 dark:text-carbon-100 shadow-soft-sm"
                      : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-100"
>>>>>>> main
                  }`}
                >
                  My Tasks ({myAssignedCount})
                </button>
                <button
                  onClick={() => setTaskViewScope("all")}
                  className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    taskViewScope === "all"
<<<<<<< HEAD
                      ? "bg-white dark:bg-neutral-700 text-slate-800 dark:text-white shadow-soft-sm"
                      : "text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-white"
=======
                      ? "bg-white dark:bg-carbon-700 text-slate-800 dark:text-carbon-100 shadow-soft-sm"
                      : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-100"
>>>>>>> main
                  }`}
                >
                  All Tasks ({tasks.length})
                </button>
              </div>
            )}

            <Link
              href="/tasks"
<<<<<<< HEAD
              className="flex items-center gap-1 rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/40 px-2.5 py-1 text-xs font-semibold text-pastel-lavender-600 dark:text-pastel-lavender-300 hover:bg-pastel-lavender-100 dark:hover:bg-pastel-lavender-900/50 transition-all"
=======
              className="flex items-center gap-1 rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 px-2.5 py-1 text-xs font-semibold text-pastel-lavender-500 dark:text-pastel-lavender-300 hover:bg-pastel-lavender-100 dark:hover:bg-pastel-lavender-500/25 transition-all"
>>>>>>> main
            >
              <span>Full Task Board</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Task Status Filters */}
<<<<<<< HEAD
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 dark:border-neutral-800 pb-3">
=======
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 dark:border-carbon-800 pb-3">
>>>>>>> main
          {(["all", "todo", "in_progress", "review", "done"] as const).map((st) => {
            const count = st === "all"
              ? relevantTasks.length
              : relevantTasks.filter((t) => t.status === st).length;
            const labels: Record<string, string> = {
              all: "All",
              todo: "To Do",
              in_progress: "In Progress",
              review: "Review",
              done: "Completed",
            };
            return (
              <button
                key={st}
                onClick={() => setTaskFilter(st)}
                className={`rounded-md border px-3 py-1 text-xs font-semibold transition-all ${
                  taskFilter === st
<<<<<<< HEAD
                    ? "border-pastel-lavender-400 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/50 text-pastel-lavender-600 dark:text-pastel-lavender-300 shadow-soft-sm"
                    : "border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-700"
=======
                    ? "border-pastel-lavender-400 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/20 text-pastel-lavender-600 dark:text-pastel-lavender-200 shadow-soft-sm"
                    : "border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800/80 text-slate-600 dark:text-carbon-300 hover:bg-slate-50 dark:hover:bg-carbon-800"
>>>>>>> main
                }`}
              >
                {labels[st]} ({count})
              </button>
            );
          })}
        </div>

        {/* Tasks List */}
        {displayTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center">
<<<<<<< HEAD
            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-pastel-mint-200 dark:border-pastel-mint-800/50 bg-pastel-mint-50 dark:bg-pastel-mint-950/40 text-pastel-mint-500 shadow-soft-sm">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="mt-3 text-xs font-bold text-slate-700 dark:text-neutral-200">
              No tasks pending in this filter
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-neutral-500">
=======
            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300 shadow-soft-sm">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="mt-3 text-xs font-bold text-slate-700 dark:text-carbon-200">
              No tasks pending in this filter
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-carbon-500">
>>>>>>> main
              {taskViewScope === "assigned"
                ? "You are all caught up! No active deliverables assigned to you right now."
                : "No tasks created in this stage."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {displayTasks.map((task) => (
              <div
                key={task.id}
<<<<<<< HEAD
                className="flex flex-col justify-between rounded-lg border border-slate-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.01] hover:border-pastel-lavender-300 hover:shadow-soft-md"
=======
                className="flex flex-col justify-between rounded-lg border border-slate-200/90 dark:border-carbon-800 bg-white dark:bg-carbon-950/60 p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.01] hover:border-pastel-lavender-300 dark:hover:border-pastel-lavender-400/40 hover:shadow-soft-md"
>>>>>>> main
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${getPriorityBadge(
                        task.priority
                      )}`}
                    >
                      {task.priority}
                    </span>

                    {task.due_date && (
<<<<<<< HEAD
                      <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400 dark:text-neutral-500">
=======
                      <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400 dark:text-carbon-500">
>>>>>>> main
                        <Calendar className="h-3 w-3" />
                        {task.due_date}
                      </span>
                    )}
                  </div>

<<<<<<< HEAD
                  <h3 className="mt-2 text-xs font-bold text-slate-900 dark:text-white leading-snug">
=======
                  <h3 className="mt-2 text-xs font-bold text-slate-900 dark:text-carbon-100 leading-snug">
>>>>>>> main
                    {task.title}
                  </h3>

                  {task.description && (
<<<<<<< HEAD
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400 line-clamp-2 leading-relaxed">
=======
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-carbon-400 line-clamp-2 leading-relaxed">
>>>>>>> main
                      {task.description}
                    </p>
                  )}
                </div>

<<<<<<< HEAD
                {/* Footer Controls: Assignees & Direct Status Action */}
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-neutral-800 pt-3">
                  {(() => {
                    const assignees = getTaskAssignees(task);
                    const visible = assignees.slice(0, 3);
                    const extraCount = Math.max(0, assignees.length - 3);
                    const labelText =
                      assignees.length === 0
                        ? "Unassigned"
                        : assignees.length === 1
                        ? assignees[0].name
                        : `${assignees[0].name} +${assignees.length - 1}`;
                    const fullNames = assignees.map((a) => a.name).join(", ");
                    return (
                      <div className="flex items-center gap-1.5 min-w-0" title={fullNames || "Unassigned"}>
                        {visible.length === 0 ? (
                          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/50 text-[9px] font-bold text-pastel-lavender-500">
                            NF
                          </div>
                        ) : (
                          <div className="flex items-center -space-x-1 shrink-0">
                            {visible.map((m) => (
                              <div
                                key={m.id}
                                className="flex h-5 w-5 items-center justify-center rounded-sm border border-pastel-lavender-200 dark:border-pastel-lavender-800/60 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/60 text-[9px] font-bold text-pastel-lavender-500 ring-1 ring-white dark:ring-neutral-900"
                              >
                                {m.avatar_initials}
                              </div>
                            ))}
                            {extraCount > 0 && (
                              <div className="flex h-5 px-1 items-center justify-center rounded-sm border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800 text-[9px] font-bold text-slate-600 dark:text-neutral-300 ring-1 ring-white dark:ring-neutral-900">
                                +{extraCount}
                              </div>
                            )}
                          </div>
                        )}
                        <span className="text-[11px] font-medium text-slate-600 dark:text-neutral-300 truncate max-w-[110px]">
                          {labelText}
                        </span>
                      </div>
                    );
                  })()}
=======
                {/* Footer Controls: Assignee & Direct Status Action */}
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-carbon-800 pt-3">
                  <div className="flex items-center gap-1.5">
                    <div className="flex h-5 w-5 items-center justify-center rounded-sm border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-[9px] font-bold text-pastel-lavender-500 dark:text-pastel-lavender-300">
                      {task.assigned_member?.avatar_initials || "NF"}
                    </div>
                    <span className="text-[11px] font-medium text-slate-600 dark:text-carbon-300 truncate max-w-[90px]">
                      {task.assigned_member?.name || "Unassigned"}
                    </span>
                  </div>
>>>>>>> main

                  {/* Inline Status Changer Dropdown */}
                  <select
                    value={task.status}
                    onChange={(e) =>
                      handleUpdateTaskStatus(task.id, e.target.value as TaskStatus)
                    }
<<<<<<< HEAD
                    className="rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-neutral-200 transition-all focus:border-pastel-lavender-400 focus:bg-white dark:focus:bg-neutral-700 focus:outline-none"
=======
                    className="rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-carbon-200 transition-all focus:border-pastel-lavender-400 focus:bg-white dark:focus:bg-carbon-800 focus:outline-none"
>>>>>>> main
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="review">In Review</option>
                    <option value="done">Completed</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

