"use client";

import React from "react";
import { Task, TaskPriority, TaskStatus } from "@/lib/types";
import { Calendar, Trash2, ArrowRight, ArrowLeft, GripVertical } from "lucide-react";

interface TaskCardProps {
  task: Task;
  onStatusChange: (id: string, newStatus: TaskStatus) => void;
  onDelete: (id: string) => void;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>, taskId: string) => void;
}

const priorityConfig: Record<TaskPriority, { label: string; bg: string; text: string; border: string }> = {
  low: {
    label: "Low",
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
  },
};

const statusOrder: TaskStatus[] = ["todo", "in_progress", "review", "done"];

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onStatusChange,
  onDelete,
  onDragStart,
}) => {
  const currentIdx = statusOrder.indexOf(task.status);
  const priorityStyle = priorityConfig[task.priority] || priorityConfig.medium;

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
      draggable
      onDragStart={(e) => onDragStart && onDragStart(e, task.id)}
      className="group relative flex cursor-default md:cursor-grab flex-col justify-between rounded-lg border border-slate-200/90 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 shadow-soft-sm transition-all duration-300 md:hover:scale-[1.02] hover:shadow-lg hover:border-pastel-lavender-300 dark:hover:border-pastel-lavender-400/40 md:active:cursor-grabbing"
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
        <h4 className="mt-2.5 text-sm font-semibold text-slate-800 dark:text-carbon-100 leading-snug">
          {task.title}
        </h4>

        {/* Description */}
        {task.description && (
          <p className="mt-1.5 text-xs text-slate-500 dark:text-carbon-400 line-clamp-2 leading-relaxed">
            {task.description}
          </p>
        )}
      </div>

      {/* Footer: Assignee, Due Date & Quick Advancement */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-carbon-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {/* Strict soft square assignee avatar */}
          <div
            title={task.assigned_member?.name || "Assigned Team Member"}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-100 dark:bg-pastel-lavender-500/20 text-[11px] font-bold text-pastel-lavender-500 dark:text-pastel-lavender-300"
          >
            {task.assigned_member?.avatar_initials || "NF"}
          </div>

          {task.due_date && (
            <div className="flex items-center gap-1 rounded-md bg-slate-50 dark:bg-carbon-800 border border-slate-200/60 dark:border-carbon-700 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:text-carbon-400">
              <Calendar className="h-3 w-3 text-slate-400 dark:text-carbon-500" />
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
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 text-slate-600 dark:text-carbon-300 transition-all duration-300 hover:scale-[1.02] hover:bg-white dark:hover:bg-carbon-700 hover:border-pastel-lavender-300 dark:hover:border-pastel-lavender-400/40 hover:text-slate-900 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          )}

          {currentIdx < statusOrder.length - 1 && (
            <button
              onClick={handleNext}
              title="Advance to next stage"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300 transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-mint-100 dark:hover:bg-pastel-mint-500/25 hover:shadow-soft-sm"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
