"use client";

import React, { useEffect, useState } from "react";
import { Task, TaskStatus, TeamMember } from "@/lib/types";
import { TaskCard } from "./TaskCard";
import { CreateTaskModal } from "./CreateTaskModal";
import { KanbanSkeleton } from "./KanbanSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  getTasks,
  createTask,
  updateTaskStatus,
  updateTaskAssignees,
  deleteTask,
  subscribeToTasks,
  getTeamMembers,
} from "@/lib/supabase";
import { getTaskAssigneeIds, getTaskAssignees } from "@/lib/taskUtils";
import { useToast } from "@/context/ToastContext";
import { Plus, Search, Kanban as KanbanIcon, List, Calendar, Trash2 } from "lucide-react";

const initialColumns: { id: TaskStatus; title: string; dot: string; countStyle: string }[] = [
  {
    id: "todo",
    title: "To Do",
    dot: "bg-pastel-lavender-ink",
    countStyle: "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink",
  },
  {
    id: "in_progress",
    title: "In Progress",
    dot: "bg-pastel-sky-ink",
    countStyle: "border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink",
  },
  {
    id: "review",
    title: "Review",
    dot: "bg-pastel-peach-ink",
    countStyle: "border-pastel-peach-border bg-pastel-peach-bg text-pastel-peach-ink",
  },
  {
    id: "done",
    title: "Done",
    dot: "bg-pastel-mint-ink",
    countStyle: "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink",
  },
];

export const KanbanBoard: React.FC = () => {
  const toast = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMember, setSelectedMember] = useState("");
  const [viewMode, setViewMode] = useState<"board" | "list">("board");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [mobileStage, setMobileStage] = useState<"all" | TaskStatus>("all");

  const saveToLocal = (newTasks: Task[]) => {
    try {
      localStorage.setItem("nexusforge_tasks", JSON.stringify(newTasks));
    } catch (e) {
      console.warn("Could not save to localStorage:", e);
    }
  };

  useEffect(() => {
    let mounted = true;

    try {
      const cached = localStorage.getItem("nexusforge_tasks");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          const userOnly = parsed.filter(
            (t) => !["task-01", "task-02", "task-03", "task-04"].includes(t.id)
          );
          setTasks(userOnly);
        }
      }
    } catch (e) {
      console.warn("Failed reading tasks from cache:", e);
    }

    async function loadBoardData() {
      try {
        const [remoteTasks, members] = await Promise.all([getTasks(), getTeamMembers()]);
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
          if (
            msg.includes("relation") ||
            msg.includes("does not exist") ||
            msg.includes("Failed to fetch")
          ) {
            setSyncNotice("Supabase tables not initialized. Showing local state.");
          }
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }
    loadBoardData();

    const unsubscribe = subscribeToTasks(() => {
      if (mounted) loadBoardData();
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
      console.warn("Updated locally:", err?.message);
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
      toast.success("Task removed", "Deleted from Supabase database");
      setSyncNotice(null);
    } catch (err: any) {
      setTasks(previous);
      saveToLocal(previous);
      const msg = err?.message || "Could not delete task from database";
      toast.error("Delete failed", msg);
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
      toast.error("Assignees save notice", err?.message || "Could not persist assignees");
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

    setTasks((prev) => {
      const next = [newTask, ...prev];
      saveToLocal(next);
      return next;
    });

    try {
      const created = await createTask(taskData);
      if (created && created.id) {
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
        toast.success("Task created", `"${created.title}" saved`);
        setSyncNotice(null);
      }
    } catch (err: any) {
      const errMsg = err?.message || "Unknown error";
      toast.error("Database save error", errMsg);
      setSyncNotice(`Task saved locally (${errMsg})`);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    const matchesQuery =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesMember = selectedMember ? getTaskAssigneeIds(t).includes(selectedMember) : true;
    return matchesQuery && matchesMember;
  });

  const totalCount = tasks.length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;
  const reviewCount = tasks.filter((t) => t.status === "review").length;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const completionRate = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {syncNotice && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-pastel-peach-border bg-pastel-peach-bg px-4 py-2.5 text-xs text-pastel-peach-ink">
          <span>{syncNotice}</span>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            className="rounded px-2 py-0.5 text-[11px] font-medium hover:bg-surface"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Tasks &amp; Deliverables
          </h1>
          <p className="mt-1 text-xs text-ink-2">
            Track sprint items across stages, switch to list view, or open the drawer to add a deliverable.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("board")}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
                viewMode === "board"
                  ? "bg-surface-elevated text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <KanbanIcon className="h-3.5 w-3.5" />
              <span>Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
                viewMode === "list"
                  ? "bg-surface-elevated text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="nf-btn-primary"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New task</span>
          </button>
        </div>
      </div>

      {/* Hairline Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-hairline divide-y sm:divide-y-0 sm:divide-x divide-hairline">
        <div className="py-3.5 pr-4">
          <p className="text-xs text-ink-muted">Total Deliverables</p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-ink">
            {totalCount}
          </p>
        </div>
        <div className="py-3.5 sm:px-5">
          <p className="text-xs text-ink-muted">In Active Flow</p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-pastel-sky-ink">
            {inProgressCount}
          </p>
        </div>
        <div className="py-3.5 lg:px-5">
          <p className="text-xs text-ink-muted">In Review</p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-pastel-peach-ink">
            {reviewCount}
          </p>
        </div>
        <div className="py-3.5 pl-4 lg:pl-5">
          <p className="text-xs text-ink-muted">Completed</p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-pastel-mint-ink">
            {doneCount} <span className="text-xs text-ink-muted">({completionRate}%)</span>
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
            <input
              type="text"
              placeholder="Search deliverables…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="nf-input pl-9"
            />
          </div>

          <select
            aria-label="Filter by team member"
            value={selectedMember}
            onChange={(e) => setSelectedMember(e.target.value)}
            className="nf-input sm:w-48"
          >
            <option value="">All assignees</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {viewMode === "board" && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:hidden">
            <button
              type="button"
              onClick={() => setMobileStage("all")}
              className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium ${
                mobileStage === "all"
                  ? "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink"
                  : "border-hairline bg-surface-elevated text-ink-2"
              }`}
            >
              All ({filteredTasks.length})
            </button>
            {initialColumns.map((col) => {
              const count = filteredTasks.filter((t) => t.status === col.id).length;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setMobileStage(col.id)}
                  className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium ${
                    mobileStage === col.id
                      ? col.countStyle
                      : "border-hairline bg-surface-elevated text-ink-2"
                  }`}
                >
                  {col.title} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Content */}
      {isLoading ? (
        <KanbanSkeleton />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={KanbanIcon}
          title="No deliverables queued"
          description="Create your first team task to start tracking progress."
          actionLabel="New task"
          onAction={() => setIsModalOpen(true)}
          accent="lavender"
        />
      ) : viewMode === "list" ? (
        <div className="overflow-x-auto">
          <table className="nf-table">
            <thead>
              <tr>
                <th>Deliverable</th>
                <th>Priority</th>
                <th>Assignees</th>
                <th>Due date</th>
                <th>Stage</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map((task) => {
                const assignees = getTaskAssignees(task, teamMembers);
                return (
                  <tr key={task.id}>
                    <td className="max-w-sm">
                      <p className="font-medium text-ink">{task.title}</p>
                      {task.description && (
                        <p className="text-[11px] text-ink-muted truncate">{task.description}</p>
                      )}
                    </td>
                    <td>
                      <span className="capitalize text-xs text-ink-2">{task.priority}</span>
                    </td>
                    <td className="text-ink-2">
                      {assignees.length === 0
                        ? "Unassigned"
                        : assignees.map((m) => m.name).join(", ")}
                    </td>
                    <td className="font-mono text-[11px] text-ink-muted whitespace-nowrap">
                      {task.due_date ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(task.due_date).toLocaleDateString()}
                        </span>
                      ) : (
                        "None"
                      )}
                    </td>
                    <td>
                      <select
                        aria-label={`Change stage for ${task.title}`}
                        value={task.status}
                        onChange={(e) =>
                          handleStatusChange(task.id, e.target.value as TaskStatus)
                        }
                        className="rounded-md border border-hairline bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink focus:border-[var(--focus-ring)] focus:outline-none"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="review">Review</option>
                        <option value="done">Done</option>
                      </select>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(task.id)}
                        aria-label={`Delete ${task.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-pastel-rose-bg hover:text-pastel-rose-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 items-start">
          {initialColumns
            .filter((col) => mobileStage === "all" || col.id === mobileStage)
            .map((column) => {
              const colTasks = filteredTasks.filter((t) => t.status === column.id);
              const isOver = dragOverColumn === column.id;

              return (
                <div
                  key={column.id}
                  onDragOver={(e) => handleDragOver(e, column.id)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, column.id)}
                  className={`flex flex-col rounded-xl border transition-colors min-h-[260px] md:min-h-[480px] p-3 ${
                    isOver
                      ? "border-[var(--focus-ring)] bg-pastel-lavender-bg"
                      : "border-hairline bg-surface"
                  }`}
                >
                  <div className="flex items-center justify-between pb-3 mb-2 border-b border-hairline">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${column.dot}`} />
                      <h2 className="text-xs font-semibold text-ink">{column.title}</h2>
                    </div>
                    <span className={`nf-badge tabular-nums ${column.countStyle}`}>
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="flex-1 space-y-2.5">
                    {colTasks.length === 0 ? (
                      <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-hairline text-xs text-ink-muted">
                        Drop tasks here
                      </div>
                    ) : (
                      colTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          teamMembers={teamMembers}
                          onStatusChange={handleStatusChange}
                          onAssigneesChange={handleAssigneesChange}
                          onDelete={handleDelete}
                          onDragStart={handleDragStart}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      <CreateTaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateTask}
        teamMembers={teamMembers}
      />
    </div>
  );
};
