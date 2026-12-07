"use client";

import React, { useEffect, useState } from "react";
import { Task, TaskStatus, TeamMember } from "@/lib/types";
import { TaskCard } from "./TaskCard";
import { CreateTaskModal } from "./CreateTaskModal";
import { KanbanSkeleton } from "./KanbanSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { getTasks, createTask, updateTaskStatus, updateTaskAssignees, deleteTask, subscribeToTasks, getTeamMembers } from "@/lib/supabase";
import { getTaskAssigneeIds, getTaskAssignees } from "@/lib/taskUtils";
import { useToast } from "@/context/ToastContext";
import { Plus, Search, Filter, Kanban as KanbanIcon, Sparkles, CheckCircle2, Clock, CheckCheck, TrendingUp } from "lucide-react";

const initialColumns: { id: TaskStatus; title: string; color: string; border: string; bg: string }[] = [
  {
    id: "todo",
    title: "To Do",
<<<<<<< HEAD
    color: "text-pastel-lavender-500",
    border: "border-pastel-lavender-200 dark:border-pastel-lavender-800/50",
    bg: "bg-pastel-lavender-50/50 dark:bg-pastel-lavender-950/20",
=======
    color: "text-pastel-lavender-500 dark:text-pastel-lavender-300",
    border: "border-pastel-lavender-200 dark:border-pastel-lavender-400/25",
    bg: "bg-pastel-lavender-50/50 dark:bg-carbon-900/70",
>>>>>>> main
  },
  {
    id: "in_progress",
    title: "In Progress",
<<<<<<< HEAD
    color: "text-pastel-sky-500",
    border: "border-pastel-sky-200 dark:border-pastel-sky-800/50",
    bg: "bg-pastel-sky-50/50 dark:bg-pastel-sky-950/20",
=======
    color: "text-pastel-sky-500 dark:text-pastel-sky-300",
    border: "border-pastel-sky-200 dark:border-pastel-sky-400/25",
    bg: "bg-pastel-sky-50/50 dark:bg-carbon-900/70",
>>>>>>> main
  },
  {
    id: "review",
    title: "Review",
<<<<<<< HEAD
    color: "text-pastel-peach-500",
    border: "border-pastel-peach-200 dark:border-pastel-peach-800/50",
    bg: "bg-pastel-peach-50/50 dark:bg-pastel-peach-950/20",
=======
    color: "text-pastel-peach-500 dark:text-pastel-peach-300",
    border: "border-pastel-peach-200 dark:border-pastel-peach-400/25",
    bg: "bg-pastel-peach-50/50 dark:bg-carbon-900/70",
>>>>>>> main
  },
  {
    id: "done",
    title: "Done",
<<<<<<< HEAD
    color: "text-pastel-mint-500",
    border: "border-pastel-mint-200 dark:border-pastel-mint-800/50",
    bg: "bg-pastel-mint-50/50 dark:bg-pastel-mint-950/20",
=======
    color: "text-pastel-mint-500 dark:text-pastel-mint-300",
    border: "border-pastel-mint-200 dark:border-pastel-mint-400/25",
    bg: "bg-pastel-mint-50/50 dark:bg-carbon-900/70",
>>>>>>> main
  },
];

export const KanbanBoard: React.FC = () => {
  const toast = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMember, setSelectedMember] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [mobileStage, setMobileStage] = useState<"all" | TaskStatus>("all");

  // Helper to persist to localStorage
  const saveToLocal = (newTasks: Task[]) => {
    try {
      localStorage.setItem("nexusforge_tasks", JSON.stringify(newTasks));
    } catch (e) {
      console.warn("Could not save to localStorage:", e);
    }
  };

  useEffect(() => {
    let mounted = true;

    // 1. Initial hydration from localStorage if available
    try {
      const cached = localStorage.getItem("nexusforge_tasks");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          const userOnly = parsed.filter((t) => !["task-01", "task-02", "task-03", "task-04"].includes(t.id));
          setTasks(userOnly);
        }
      }
    } catch (e) {
      console.warn("Failed reading tasks from cache:", e);
    }

    // 2. Fetch live data exclusively from Supabase
    async function loadBoardData() {
      try {
        const [remoteTasks, members] = await Promise.all([
          getTasks(),
          getTeamMembers(),
        ]);
        if (mounted) {
          setTasks(remoteTasks || []);
          setTeamMembers(members || []);
          saveToLocal(remoteTasks || []);
          setSyncNotice(null);
        }
      } catch (err: any) {
        if (mounted) {
          const msg = err?.message || "Database connection unverified";
          console.warn("Supabase load notice:", msg);
          if (msg.includes("relation") || msg.includes("does not exist") || msg.includes("Failed to fetch")) {
            setSyncNotice("Supabase tables not initialized or reachable. Showing local state.");
          }
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }
    loadBoardData();

    // 3. Subscribe to live task updates via Supabase Realtime
    const unsubscribe = subscribeToTasks(() => {
      if (mounted) {
        loadBoardData();
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    const updated = tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t));
    setTasks(updated);
    saveToLocal(updated);

    try {
      await updateTaskStatus(taskId, newStatus);
    } catch (err: any) {
      console.warn("Updated locally (Supabase write failed):", err?.message);
    }
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, taskId: string) => {
    e.dataTransfer.setData("text/plain", taskId);
    setDraggedTaskId(taskId);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault();
    setDragOverColumn(status);
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, newStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
    if (taskId) {
      handleStatusChange(taskId, newStatus);
    }
    setDraggedTaskId(null);
    setDragOverColumn(null);
  };

  const handleDelete = async (taskId: string) => {
    const previous = [...tasks];
    const updated = tasks.filter((t) => t.id !== taskId);
    setTasks(updated);
    saveToLocal(updated);

    try {
      await deleteTask(taskId);
      toast.success("Task Removed", "Deleted from Supabase database");
      setSyncNotice(null);
    } catch (err: any) {
      console.error("Delete task failed:", err);
      // Revert optimistic delete if database rejected
      setTasks(previous);
      saveToLocal(previous);
      const msg = err?.message || "Could not delete task from database";
      toast.error("Delete Failed", msg);
      setSyncNotice(`Database error: ${msg}`);
    }
  };

  const handleAssigneesChange = async (taskId: string, assigneeIds: string[]) => {
    const cleanIds = Array.from(new Set(assigneeIds.filter((id) => Boolean(id && id.trim()))));
    const resolvedMembers = teamMembers.filter((m) => cleanIds.includes(m.id));
    const updated = tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            assigned_to: cleanIds[0] || null,
            assigned_to_ids: cleanIds,
            assigned_member: resolvedMembers[0] || null,
            assigned_members: resolvedMembers,
          }
        : t
    );
    setTasks(updated);
    saveToLocal(updated);

    try {
      await updateTaskAssignees(taskId, cleanIds);
    } catch (err: any) {
      console.warn("Updated assignees locally (Supabase write notice):", err?.message);
      toast.error("Assignees Save Notice", err?.message || "Could not persist assignees to Supabase");
    }
  };

  const handleCreateTask = async (taskData: Partial<Task>) => {
    const assigneeIds = getTaskAssigneeIds(taskData);
    const assignedMembers = getTaskAssignees(taskData, teamMembers);
    const assignedMember = assignedMembers[0] || null;
    const tempId = `task-${Date.now()}`;
    const newTask: Task = {
      id: tempId,
      title: taskData.title || "",
      description: taskData.description || null,
      status: taskData.status || "todo",
      priority: taskData.priority || "medium",
      assigned_to: assigneeIds[0] || null,
      assigned_to_ids: assigneeIds,
      assigned_member: assignedMember,
      assigned_members: assignedMembers,
      due_date: taskData.due_date || null,
      created_by: "usr_dev_03",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Save immediately to local state and localStorage
    setTasks((prev) => {
      const next = [newTask, ...prev];
      saveToLocal(next);
      return next;
    });

    // Persist to Supabase
    try {
      const created = await createTask(taskData);
      if (created && created.id) {
        // Ensure local resolved multi-assignees stay intact if DB column migration hasn't run yet
        const mergedCreated: Task = {
          ...created,
          assigned_to_ids:
            created.assigned_to_ids && created.assigned_to_ids.length > 0
              ? created.assigned_to_ids
              : assigneeIds,
          assigned_members:
            created.assigned_members && created.assigned_members.length > 0
              ? created.assigned_members
              : assignedMembers,
        };
        setTasks((prev) => {
          const finalized = prev.map((t) => (t.id === tempId ? mergedCreated : t));
          saveToLocal(finalized);
          return finalized;
        });
        toast.success("Task Created", `"${created.title}" saved to database`);
        setSyncNotice(null);
      }
    } catch (err: any) {
      const errMsg = err?.message || "Unknown error";
      console.error("Supabase save error (kept in browser storage):", errMsg);
      toast.error("Database Save Error", errMsg);
      setSyncNotice(`Task saved in browser memory! (Supabase notice: ${errMsg})`);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    const matchesQuery =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesMember = selectedMember
      ? getTaskAssigneeIds(t).includes(selectedMember)
      : true;
    return matchesQuery && matchesMember;
  });

  const totalCount = tasks.length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;
  const reviewCount = tasks.filter((t) => t.status === "review").length;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const completionRate = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Notice Banner if offline or database unseeded */}
      {syncNotice && (
<<<<<<< HEAD
        <div className="flex items-center justify-between rounded-md border border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-50/90 dark:bg-pastel-peach-950/40 px-4 py-2.5 text-xs text-slate-700 dark:text-neutral-200 shadow-soft-sm transition-all duration-300">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-pastel-peach-200 dark:bg-pastel-peach-900 text-pastel-peach-600 dark:text-pastel-peach-300 font-bold text-[10px]">!</span>
=======
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-pastel-peach-200 dark:border-pastel-peach-400/30 bg-pastel-peach-50/90 dark:bg-pastel-peach-500/15 px-4 py-2.5 text-xs text-slate-700 dark:text-pastel-peach-200 shadow-soft-sm transition-all duration-300">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-pastel-peach-200 dark:bg-pastel-peach-500/30 text-pastel-peach-500 dark:text-pastel-peach-200 font-bold text-[10px]">!</span>
>>>>>>> main
            <span>{syncNotice}</span>
          </div>
          <button
            onClick={() => setSyncNotice(null)}
<<<<<<< HEAD
            className="rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-neutral-400 hover:bg-pastel-peach-100 dark:hover:bg-pastel-peach-900/60 hover:text-slate-800 dark:hover:text-white"
=======
            className="rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-carbon-300 hover:bg-pastel-peach-100 dark:hover:bg-pastel-peach-500/20 hover:text-slate-800 dark:hover:text-white"
>>>>>>> main
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Sprint Overview Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {/* Total Tasks */}
<<<<<<< HEAD
        <div className="flex items-center gap-3.5 rounded-lg border border-pastel-lavender-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-lg">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/50 text-pastel-lavender-500 shadow-soft-sm">
            <KanbanIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-neutral-500">Total Work Items</p>
            <p className="text-xl font-bold text-slate-800 dark:text-white">{totalCount}</p>
=======
        <div className="flex items-center gap-3 rounded-lg border border-pastel-lavender-200/90 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-3 sm:p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.02] hover:shadow-lg">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 shadow-soft-sm">
            <KanbanIcon className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-carbon-500 truncate">Total Work Items</p>
            <p className="text-lg sm:text-xl font-bold text-slate-800 dark:text-carbon-100">{totalCount}</p>
>>>>>>> main
          </div>
        </div>

        {/* In Progress */}
<<<<<<< HEAD
        <div className="flex items-center gap-3.5 rounded-lg border border-pastel-sky-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-lg">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-pastel-sky-200 dark:border-pastel-sky-800/50 bg-pastel-sky-50 dark:bg-pastel-sky-950/50 text-pastel-sky-500 shadow-soft-sm">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-neutral-500">In Active Flow</p>
            <p className="text-xl font-bold text-slate-800 dark:text-white">{inProgressCount}</p>
=======
        <div className="flex items-center gap-3 rounded-lg border border-pastel-sky-200/90 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-3 sm:p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.02] hover:shadow-lg">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50 dark:bg-pastel-sky-500/15 text-pastel-sky-500 dark:text-pastel-sky-300 shadow-soft-sm">
            <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-carbon-500 truncate">In Active Flow</p>
            <p className="text-lg sm:text-xl font-bold text-slate-800 dark:text-carbon-100">{inProgressCount}</p>
>>>>>>> main
          </div>
        </div>

        {/* Under Review */}
<<<<<<< HEAD
        <div className="flex items-center gap-3.5 rounded-lg border border-pastel-peach-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-lg">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-50 dark:bg-pastel-peach-950/50 text-pastel-peach-500 shadow-soft-sm">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-neutral-500">Editorial Review</p>
            <p className="text-xl font-bold text-slate-800 dark:text-white">{reviewCount}</p>
=======
        <div className="flex items-center gap-3 rounded-lg border border-pastel-peach-200/90 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-3 sm:p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.02] hover:shadow-lg">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-md border border-pastel-peach-200 dark:border-pastel-peach-400/30 bg-pastel-peach-50 dark:bg-pastel-peach-500/15 text-pastel-peach-500 dark:text-pastel-peach-300 shadow-soft-sm">
            <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-carbon-500 truncate">Editorial Review</p>
            <p className="text-lg sm:text-xl font-bold text-slate-800 dark:text-carbon-100">{reviewCount}</p>
>>>>>>> main
          </div>
        </div>

        {/* Completed Rate */}
<<<<<<< HEAD
        <div className="flex items-center gap-3.5 rounded-lg border border-pastel-mint-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-lg">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-pastel-mint-200 dark:border-pastel-mint-800/50 bg-pastel-mint-50 dark:bg-pastel-mint-950/50 text-pastel-mint-500 shadow-soft-sm">
            <CheckCheck className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-neutral-500">Delivered</p>
              <span className="rounded-md border border-pastel-mint-200 dark:border-pastel-mint-800/50 bg-pastel-mint-50 dark:bg-pastel-mint-950/50 px-1.5 py-0.5 text-[10px] font-bold text-pastel-mint-600 dark:text-pastel-mint-400">{completionRate}%</span>
            </div>
            <p className="text-xl font-bold text-slate-800 dark:text-white">{doneCount}</p>
=======
        <div className="flex items-center gap-3 rounded-lg border border-pastel-mint-200/90 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-3 sm:p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.02] hover:shadow-lg">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-md border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300 shadow-soft-sm">
            <CheckCheck className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-carbon-500 truncate">Delivered</p>
              <span className="rounded-md border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 px-1.5 py-0.5 text-[10px] font-bold text-pastel-mint-500 dark:text-pastel-mint-300">{completionRate}%</span>
            </div>
            <p className="text-lg sm:text-xl font-bold text-slate-800 dark:text-carbon-100">{doneCount}</p>
>>>>>>> main
          </div>
        </div>
      </div>

      {/* Top action & filter bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
<<<<<<< HEAD
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-white">
            Sprint & Delivery Board
          </h2>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Drag and drop tasks across stages or use quick advancement controls
=======
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-800 dark:text-carbon-100">
            Sprint & Delivery Board
          </h2>
          <p className="text-xs text-slate-500 dark:text-carbon-400">
            <span className="hidden md:inline">Drag and drop tasks across stages or use quick advancement controls</span>
            <span className="md:hidden">Filter by stage or use the arrow buttons on any card to advance tasks</span>
>>>>>>> main
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          {/* Search box with strict soft square */}
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400 dark:text-carbon-500" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
<<<<<<< HEAD
              className="h-9 w-48 rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-8 pr-3 text-xs text-slate-700 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-950/40 sm:w-56"
            />
          </div>

          {/* Member select */}
          <select
            value={selectedMember}
            onChange={(e) => setSelectedMember(e.target.value)}
            className="h-9 rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 text-xs font-medium text-slate-700 dark:text-neutral-100 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-950/40"
          >
            <option value="">All Team Members</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
=======
              className="h-9 w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 pl-8 pr-3 text-base sm:text-xs text-slate-700 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
            />
          </div>

          <div className="flex items-center gap-2.5">
            {/* Member select */}
            <select
              value={selectedMember}
              onChange={(e) => setSelectedMember(e.target.value)}
              className="h-9 flex-1 sm:flex-none rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 text-base sm:text-xs font-medium text-slate-700 dark:text-carbon-200 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
            >
              <option value="">All Team Members</option>
              {teamMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
>>>>>>> main

            {/* Create Task Button: STRICT soft square (no rounded-full) */}
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border border-pastel-lavender-300 dark:border-pastel-lavender-400/50 bg-pastel-lavender-500 px-3.5 text-xs font-semibold text-white shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-lavender-400 hover:shadow-soft-md active:scale-95"
            >
              <Plus className="h-4 w-4" />
              <span>New Task</span>
            </button>
          </div>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <KanbanSkeleton />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={KanbanIcon}
          title="Sprint delivery board is empty"
          description="Your team workspace has no active tasks. Create a new task to organize your sprints, set priorities, and assign deliverables."
          actionLabel="Create First Task"
          onAction={() => setIsModalOpen(true)}
          accent="lavender"
        />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching tasks found"
          description={`No tasks match "${searchQuery}" or the selected assignee. Try adjusting or resetting your filter criteria.`}
          actionLabel="Reset Search & Filters"
          onAction={() => {
            setSearchQuery("");
            setSelectedMember("");
          }}
          accent="lavender"
        />
      ) : (
        <div className="space-y-4">
          {/* Mobile Stage Switcher Pills */}
          <div className="flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setMobileStage("all")}
              className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold transition-all ${
                mobileStage === "all"
                  ? "border-pastel-lavender-400 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/20 text-pastel-lavender-600 dark:text-pastel-lavender-200 shadow-soft-sm"
                  : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 text-slate-600 dark:text-carbon-300"
              }`}
            >
              All ({filteredTasks.length})
            </button>
            {initialColumns.map((col) => {
              const count = filteredTasks.filter((t) => t.status === col.id).length;
              return (
                <button
                  type="button"
                  key={col.id}
                  onClick={() => setMobileStage(col.id)}
                  className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold transition-all ${
                    mobileStage === col.id
                      ? "border-pastel-lavender-400 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/20 text-pastel-lavender-600 dark:text-pastel-lavender-200 shadow-soft-sm"
                      : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 text-slate-600 dark:text-carbon-300"
                  }`}
                >
                  {col.title} ({count})
                </button>
              );
            })}
          </div>

<<<<<<< HEAD
            return (
              <div
                key={col.id}
                onDragOver={(e) => handleDragOver(e, col.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, col.id)}
                className={`flex flex-col rounded-lg border p-4 transition-all duration-300 ${col.border} ${col.bg} ${
                  isOver ? "border-pastel-lavender-400 bg-pastel-lavender-100/50 dark:bg-pastel-lavender-950/40 shadow-soft-md scale-[1.01]" : ""
                }`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/60 dark:border-neutral-800">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-sm bg-current ${col.color}`} />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-200">
                      {col.title}
                    </h3>
                  </div>

                  {/* Soft square counter badge: rounded-md */}
                  <span className="flex h-5 items-center justify-center rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2 text-[11px] font-semibold text-slate-600 dark:text-neutral-300 shadow-soft-sm">
                    {colTasks.length}
                  </span>
                </div>

                {/* Column Task Cards */}
                <div className="flex flex-col gap-3 min-h-[350px]">
                  {colTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      teamMembers={teamMembers}
                      onStatusChange={handleStatusChange}
                      onAssigneesChange={handleAssigneesChange}
                      onDelete={handleDelete}
                      onDragStart={handleDragStart}
                    />
                  ))}

                  {colTasks.length === 0 && (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-md border border-dashed border-slate-200/90 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/40 p-6 text-center">
                      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-slate-400 shadow-soft-sm mb-2">
                        <KanbanIcon className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-semibold text-slate-700 dark:text-neutral-200">No {col.title} tasks</span>
                      <span className="mt-0.5 text-[11px] text-slate-400 dark:text-neutral-500">Drag items here or add new</span>
                      <button
                        onClick={() => setIsModalOpen(true)}
                        className="mt-3 flex items-center gap-1 rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-neutral-300 transition-all duration-300 hover:scale-[1.02] hover:border-pastel-lavender-300 hover:bg-pastel-lavender-50 dark:hover:bg-pastel-lavender-950/40 hover:text-pastel-lavender-500 shadow-soft-sm"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Add Task</span>
                      </button>
                    </div>
                  )}
=======
          {/* Kanban 4-Column Layout with Native Drag & Drop */}
          <div className="grid grid-cols-1 gap-4 md:gap-5 md:grid-cols-2 xl:grid-cols-4">
            {initialColumns.map((col) => {
              const colTasks = filteredTasks.filter((t) => t.status === col.id);
              const isOver = dragOverColumn === col.id;
              const isHiddenOnMobile = mobileStage !== "all" && mobileStage !== col.id;

              return (
                <div
                  key={col.id}
                  onDragOver={(e) => handleDragOver(e, col.id)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, col.id)}
                  className={`${isHiddenOnMobile ? "hidden md:flex" : "flex"} flex-col rounded-lg border p-3.5 sm:p-4 transition-all duration-300 ${col.border} ${col.bg} ${
                    isOver ? "border-pastel-lavender-400 bg-pastel-lavender-100/50 dark:bg-pastel-lavender-500/15 shadow-soft-md scale-[1.01]" : ""
                  }`}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/60 dark:border-carbon-800">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-sm bg-current ${col.color}`} />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-carbon-200">
                        {col.title}
                      </h3>
                    </div>

                    {/* Soft square counter badge: rounded-md */}
                    <span className="flex h-5 items-center justify-center rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 px-2 text-[11px] font-semibold text-slate-600 dark:text-carbon-300 shadow-soft-sm">
                      {colTasks.length}
                    </span>
                  </div>

                  {/* Column Task Cards */}
                  <div className="flex flex-col gap-3 min-h-[150px] md:min-h-[350px]">
                    {colTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onStatusChange={handleStatusChange}
                        onDelete={handleDelete}
                        onDragStart={handleDragStart}
                      />
                    ))}

                    {colTasks.length === 0 && (
                      <div className="flex flex-1 flex-col items-center justify-center rounded-md border border-dashed border-slate-200/90 dark:border-carbon-800 bg-white/40 dark:bg-carbon-950/40 p-6 text-center">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-700 text-slate-400 dark:text-carbon-500 shadow-soft-sm mb-2">
                          <KanbanIcon className="h-4 w-4" />
                        </div>
                        <span className="text-xs font-semibold text-slate-700 dark:text-carbon-200">No {col.title} tasks</span>
                        <span className="mt-0.5 text-[11px] text-slate-400 dark:text-carbon-500">Drag items here or add new</span>
                        <button
                          onClick={() => setIsModalOpen(true)}
                          className="mt-3 flex items-center gap-1 rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-carbon-300 transition-all duration-300 hover:scale-[1.02] hover:border-pastel-lavender-300 hover:bg-pastel-lavender-50 dark:hover:bg-pastel-lavender-500/20 hover:text-pastel-lavender-500 dark:hover:text-pastel-lavender-300 shadow-soft-sm"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Add Task</span>
                        </button>
                      </div>
                    )}
                  </div>
>>>>>>> main
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Task Creation Modal */}
      <CreateTaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateTask}
        teamMembers={teamMembers}
      />
    </div>
  );
};
