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

const priorityConfig: Record<TaskPriority, { label: string; style: string }> = {
  low: {
    label: "Low",
    style: "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink",
  },
  medium: {
    label: "Medium",
    style: "border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink",
  },
  high: {
    label: "High",
    style: "border-pastel-peach-border bg-pastel-peach-bg text-pastel-peach-ink",
  },
  urgent: {
    label: "Urgent",
    style: "border-pastel-rose-border bg-pastel-rose-bg text-pastel-rose-ink",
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
      : "Unassigned, click to assign";

  const handleToggleAssignee = (memberId: string) => {
    if (!onAssigneesChange) return;
    const nextIds = assignedIds.includes(memberId)
      ? assignedIds.filter((id) => id !== memberId)
      : [...assignedIds, memberId];
    onAssigneesChange(task.id, nextIds);
  };

  return (
    <div
      draggable={!assigneeMenuOpen}
      onDragStart={(e) => !assigneeMenuOpen && onDragStart && onDragStart(e, task.id)}
      className="group relative flex cursor-default md:cursor-grab flex-col justify-between rounded-lg border border-hairline bg-surface-elevated p-3 transition-colors hover:border-hairline-strong md:active:cursor-grabbing"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <GripVertical className="h-3.5 w-3.5 text-ink-muted opacity-50 group-hover:opacity-100 transition-opacity" />
            <span className={`nf-badge ${priorityStyle.style}`}>{priorityStyle.label}</span>
          </div>

          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label={`Delete ${task.title}`}
            className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-pastel-rose-bg hover:text-pastel-rose-ink"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <h3 className="mt-2.5 text-[13px] font-semibold text-ink leading-snug">
          {task.title}
        </h3>

        {task.description && (
          <p className="mt-1 text-xs text-ink-2 line-clamp-2 leading-relaxed">
            {task.description}
          </p>
        )}
      </div>

      <div className="mt-3 pt-2.5 border-t border-hairline flex items-center justify-between gap-2">
        <div className="relative flex items-center gap-2" ref={menuRef}>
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
          >
            {visibleAssignees.length === 0 ? (
              <div className="flex h-6 w-6 items-center justify-center rounded border border-dashed border-hairline-strong bg-surface text-ink-muted">
                {onAssigneesChange && teamMembers.length > 0 ? (
                  <UserPlus className="h-3 w-3" />
                ) : (
                  <Users className="h-3 w-3" />
                )}
              </div>
            ) : (
              <div className="flex items-center -space-x-1">
                {visibleAssignees.map((member) => (
                  <div
                    key={member.id}
                    className="flex h-6 w-6 items-center justify-center rounded border border-pastel-lavender-border bg-pastel-lavender-bg text-[10px] font-semibold text-pastel-lavender-ink ring-2 ring-surface-elevated"
                  >
                    {member.avatar_initials}
                  </div>
                ))}
                {overflowCount > 0 && (
                  <div className="flex h-6 px-1.5 items-center justify-center rounded border border-hairline bg-surface text-[10px] font-semibold text-ink-2 ring-2 ring-surface-elevated">
                    +{overflowCount}
                  </div>
                )}
              </div>
            )}
          </button>

          {assigneeMenuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-8 left-0 z-30 w-56 rounded-lg border border-hairline-strong bg-surface-elevated p-2 shadow-soft-sm"
            >
              <div className="flex items-center justify-between border-b border-hairline px-2 pb-1.5 mb-1">
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <Users className="h-3 w-3" />
                  Assignees
                </span>
                <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                  {assignedIds.length}
                </span>
              </div>
              <div className="max-h-44 space-y-0.5 overflow-y-auto">
                {teamMembers.map((member) => {
                  const isAssigned = assignedIds.includes(member.id);
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => handleToggleAssignee(member.id)}
                      className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                        isAssigned
                          ? "bg-pastel-lavender-bg text-pastel-lavender-ink font-medium"
                          : "text-ink-2 hover:bg-surface hover:text-ink"
                      }`}
                    >
                      <span className="truncate">{member.name}</span>
                      {isAssigned && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {task.due_date && (
            <div className="flex items-center gap-1 text-[11px] font-mono text-ink-muted">
              <Calendar className="h-3 w-3" />
              <span>
                {new Date(task.due_date).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1">
          {currentIdx > 0 && (
            <button
              type="button"
              onClick={() => onStatusChange(task.id, statusOrder[currentIdx - 1])}
              aria-label="Move back"
              className="flex h-7 w-7 items-center justify-center rounded border border-hairline bg-surface text-ink-2 transition-colors hover:border-hairline-strong hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          )}
          {currentIdx < statusOrder.length - 1 && (
            <button
              type="button"
              onClick={() => onStatusChange(task.id, statusOrder[currentIdx + 1])}
              aria-label="Advance stage"
              className="flex h-7 w-7 items-center justify-center rounded border border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink transition-colors"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
