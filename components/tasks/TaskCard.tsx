"use client";

import React, { useState, useRef, useEffect } from "react";
import { Task, TaskPriority, TaskStatus, TeamMember } from "@/lib/types";
import { getTaskAssigneeIds, getTaskAssignees } from "@/lib/taskUtils";
import { Calendar, Trash2, ArrowRight, ArrowLeft, GripVertical, Users, Check, UserPlus } from "lucide-react";

interface TaskCardProps {
  task: Task;
  teamMembers?: TeamMember[];
  onStatusChange: (id: string, newStatus: TaskStatus) => void;
  onAssigneesChange?: (id: string, assigneeIds: string[]) => void;
  onDelete: (id: string) => void;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>, taskId: string) => void;
}

const priorityConfig: Record<TaskPriority, { label: string; bg: string; text: string; border: string }> = {
  low: {
    label: "Low",
<<<<<<< HEAD
    bg: "bg-pastel-mint-50 dark:bg-pastel-mint-950/40",
    text: "text-pastel-mint-600 dark:text-pastel-mint-300",
    border: "border-pastel-mint-200 dark:border-pastel-mint-800/50",
  },
  medium: {
    label: "Medium",
    bg: "bg-pastel-sky-50 dark:bg-pastel-sky-950/40",
    text: "text-pastel-sky-600 dark:text-pastel-sky-300",
    border: "border-pastel-sky-200 dark:border-pastel-sky-800/50",
  },
  high: {
    label: "High",
    bg: "bg-pastel-peach-50 dark:bg-pastel-peach-950/40",
    text: "text-pastel-peach-600 dark:text-pastel-peach-300",
    border: "border-pastel-peach-200 dark:border-pastel-peach-800/50",
  },
  urgent: {
    label: "Urgent",
    bg: "bg-red-50 dark:bg-rose-950/40",
    text: "text-rose-600 dark:text-rose-400",
    border: "border-rose-200 dark:border-rose-800/50",
=======
    bg: "bg-pastel-mint-50 dark:bg-pastel-mint-500/15",
    text: "text-pastel-mint-500 dark:text-pastel-mint-300",
    border: "border-pastel-mint-200 dark:border-pastel-mint-400/30",
  },
  medium: {
    label: "Medium",
    bg: "bg-pastel-sky-50 dark:bg-pastel-sky-500/15",
    text: "text-pastel-sky-500 dark:text-pastel-sky-300",
    border: "border-pastel-sky-200 dark:border-pastel-sky-400/30",
  },
  high: {
    label: "High",
    bg: "bg-pastel-peach-50 dark:bg-pastel-peach-500/15",
    text: "text-pastel-peach-500 dark:text-pastel-peach-300",
    border: "border-pastel-peach-200 dark:border-pastel-peach-400/30",
  },
  urgent: {
    label: "Urgent",
    bg: "bg-red-50 dark:bg-rose-500/15",
    text: "text-rose-600 dark:text-rose-300",
    border: "border-rose-200 dark:border-rose-400/30",
>>>>>>> main
  },
};

const statusOrder: TaskStatus[] = ["todo", "in_progress", "review", "done"];

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  teamMembers = [],
  onStatusChange,
  onAssigneesChange,
  onDelete,
  onDragStart,
}) => {
  const [assigneeMenuOpen, setAssigneeMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!assigneeMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAssigneeMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [assigneeMenuOpen]);

  const currentIdx = statusOrder.indexOf(task.status);
  const priorityStyle = priorityConfig[task.priority] || priorityConfig.medium;
  const assignees = getTaskAssignees(task, teamMembers);
  const assignedIds = getTaskAssigneeIds(task);
  const visibleAssignees = assignees.slice(0, 3);
  const overflowCount = Math.max(0, assignees.length - 3);
  const assigneeTooltip =
    assignees.length > 0
      ? assignees.map((m) => m.name).join(", ")
      : "Unassigned — click to assign";

  const handleToggleAssignee = (memberId: string) => {
    if (!onAssigneesChange) return;
    const nextIds = assignedIds.includes(memberId)
      ? assignedIds.filter((id) => id !== memberId)
      : [...assignedIds, memberId];
    onAssigneesChange(task.id, nextIds);
  };

  const handleNext = () => {
    if (currentIdx < statusOrder.length - 1) {
      onStatusChange(task.id, statusOrder[currentIdx + 1]);
    }
  };

  const handlePrev = () => {
    if (currentIdx > 0) {
      onStatusChange(task.id, statusOrder[currentIdx - 1]);
    }
  };

  return (
    <div
<<<<<<< HEAD
      draggable={!assigneeMenuOpen}
      onDragStart={(e) => !assigneeMenuOpen && onDragStart && onDragStart(e, task.id)}
      className="group relative flex cursor-grab flex-col justify-between rounded-lg border border-slate-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:border-pastel-lavender-300 active:cursor-grabbing"
=======
      draggable
      onDragStart={(e) => onDragStart && onDragStart(e, task.id)}
      className="group relative flex cursor-default md:cursor-grab flex-col justify-between rounded-lg border border-slate-200/90 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.02] hover:shadow-lg hover:border-pastel-lavender-300 dark:hover:border-pastel-lavender-400/40 md:active:cursor-grabbing"
>>>>>>> main
    >
      <div>
        {/* Header Tags: Priority & Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <GripVertical className="h-3.5 w-3.5 text-slate-300 dark:text-carbon-600 group-hover:text-slate-400 dark:group-hover:text-carbon-400 transition-colors" />
            {/* Strict soft square badge: rounded-md, NEVER rounded-full */}
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${priorityStyle.bg} ${priorityStyle.text} ${priorityStyle.border}`}
            >
              {priorityStyle.label}
            </span>
          </div>

          <button
            onClick={() => onDelete(task.id)}
            title="Delete task"
            className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 flex h-8 w-8 sm:h-6 sm:w-6 items-center justify-center rounded-md text-slate-400 dark:text-carbon-500 transition-all duration-300 hover:bg-pastel-peach-100 dark:hover:bg-pastel-peach-500/20 hover:text-pastel-peach-500 dark:hover:text-pastel-peach-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Title */}
<<<<<<< HEAD
        <h4 className="mt-2.5 text-sm font-semibold text-slate-800 dark:text-neutral-100 leading-snug">
=======
        <h4 className="mt-2.5 text-sm font-semibold text-slate-800 dark:text-carbon-100 leading-snug">
>>>>>>> main
          {task.title}
        </h4>

        {/* Description */}
        {task.description && (
<<<<<<< HEAD
          <p className="mt-1.5 text-xs text-slate-500 dark:text-neutral-400 line-clamp-2 leading-relaxed">
=======
          <p className="mt-1.5 text-xs text-slate-500 dark:text-carbon-400 line-clamp-2 leading-relaxed">
>>>>>>> main
            {task.description}
          </p>
        )}
      </div>

<<<<<<< HEAD
      {/* Footer: Assignees, Due Date & Quick Advancement */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between gap-2">
        <div className="relative flex items-center gap-2" ref={menuRef}>
          {/* Strict soft square assignee avatar(s) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onAssigneesChange && teamMembers.length > 0) {
                setAssigneeMenuOpen((prev) => !prev);
              }
            }}
            title={assigneeTooltip}
            className={`flex items-center ${
              onAssigneesChange && teamMembers.length > 0
                ? "cursor-pointer hover:opacity-85"
                : "cursor-default"
            }`}
=======
      {/* Footer: Assignee, Due Date & Quick Advancement */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-carbon-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {/* Strict soft square assignee avatar */}
          <div
            title={task.assigned_member?.name || "Assigned Team Member"}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-100 dark:bg-pastel-lavender-500/20 text-[11px] font-bold text-pastel-lavender-500 dark:text-pastel-lavender-300"
>>>>>>> main
          >
            {visibleAssignees.length === 0 ? (
              <div className="flex h-7 w-7 items-center justify-center rounded-md border border-dashed border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-slate-400">
                <UserPlus className="h-3.5 w-3.5" />
              </div>
            ) : (
              <div className="flex items-center -space-x-1.5">
                {visibleAssignees.map((member) => (
                  <div
                    key={member.id}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800 bg-pastel-lavender-100 dark:bg-pastel-lavender-950 text-[10px] font-bold text-pastel-lavender-500 ring-2 ring-white dark:ring-neutral-900"
                  >
                    {member.avatar_initials}
                  </div>
                ))}
                {overflowCount > 0 && (
                  <div className="flex h-7 px-1.5 items-center justify-center rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800 text-[10px] font-bold text-slate-600 dark:text-neutral-300 ring-2 ring-white dark:ring-neutral-900">
                    +{overflowCount}
                  </div>
                )}
              </div>
            )}
          </button>

          {/* Inline multi-assignee editor popover */}
          {assigneeMenuOpen && onAssigneesChange && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-9 left-0 z-30 w-56 rounded-lg border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2 shadow-soft-lg"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-1.5 mb-1.5 px-1">
                <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-neutral-200">
                  <Users className="h-3 w-3 text-pastel-lavender-500" />
                  Assignees ({assignedIds.length})
                </span>
                {assignedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onAssigneesChange(task.id, [])}
                    className="text-[10px] font-medium text-rose-500 hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="max-h-44 overflow-y-auto space-y-0.5">
                {teamMembers.map((member) => {
                  const isAssigned = assignedIds.includes(member.id);
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => handleToggleAssignee(member.id)}
                      className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                        isAssigned
                          ? "bg-pastel-lavender-50 dark:bg-pastel-lavender-950/40 text-slate-900 dark:text-white"
                          : "text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-800"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-pastel-lavender-200 dark:border-pastel-lavender-800 bg-pastel-lavender-100 dark:bg-pastel-lavender-950/50 text-[9px] font-bold text-pastel-lavender-500">
                          {member.avatar_initials}
                        </span>
                        <span className="truncate font-medium">{member.name}</span>
                      </div>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          isAssigned
                            ? "border-pastel-lavender-500 bg-pastel-lavender-500 text-white"
                            : "border-slate-300 dark:border-neutral-600"
                        }`}
                      >
                        {isAssigned && <Check className="h-2.5 w-2.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {task.due_date && (
<<<<<<< HEAD
            <div className="flex items-center gap-1 rounded-md bg-slate-50 dark:bg-neutral-800 border border-slate-200/60 dark:border-neutral-700 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:text-neutral-400">
              <Calendar className="h-3 w-3 text-slate-400" />
=======
            <div className="flex items-center gap-1 rounded-md bg-slate-50 dark:bg-carbon-800 border border-slate-200/60 dark:border-carbon-700 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:text-carbon-400">
              <Calendar className="h-3 w-3 text-slate-400 dark:text-carbon-500" />
>>>>>>> main
              <span>{task.due_date}</span>
            </div>
          )}
        </div>

        {/* Status Stage progression controls */}
        <div className="flex items-center gap-1">
          {currentIdx > 0 && (
            <button
              onClick={handlePrev}
              title="Move backward"
<<<<<<< HEAD
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 transition-all duration-300 hover:scale-[1.02] hover:bg-white hover:border-pastel-lavender-300 hover:text-slate-900"
=======
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 text-slate-600 dark:text-carbon-300 transition-all duration-300 hover:scale-[1.02] hover:bg-white dark:hover:bg-carbon-700 hover:border-pastel-lavender-300 dark:hover:border-pastel-lavender-400/40 hover:text-slate-900 dark:hover:text-white"
>>>>>>> main
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          )}

          {currentIdx < statusOrder.length - 1 && (
            <button
              onClick={handleNext}
              title="Advance to next stage"
<<<<<<< HEAD
              className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-mint-200 dark:border-pastel-mint-800/50 bg-pastel-mint-50 dark:bg-pastel-mint-950/30 text-pastel-mint-500 transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-mint-100 hover:shadow-soft-sm"
=======
              className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300 transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-mint-100 dark:hover:bg-pastel-mint-500/25 hover:shadow-soft-sm"
>>>>>>> main
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
