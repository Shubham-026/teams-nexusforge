"use client";

import React, { useState } from "react";
import { Task, TaskPriority, TaskStatus, TeamMember } from "@/lib/types";
import { Drawer } from "@/components/ui/Drawer";
import { Plus, AlertCircle, Users, Check, Search } from "lucide-react";

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (taskData: Partial<Task>) => Promise<void>;
  teamMembers: TeamMember[];
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  teamMembers,
}) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleMember = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const filteredMembers = teamMembers.filter((m) => {
    if (!memberSearch.trim()) return true;
    const q = memberSearch.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q)
    );
  });

  const selectedMembers = teamMembers.filter((m) => selectedMemberIds.includes(m.id));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please provide a task title");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onSubmit({
        title,
        description: description.trim() ? description : null,
        priority,
        status,
        assigned_to: selectedMemberIds[0] || null,
        assigned_to_ids: selectedMemberIds,
        due_date: dueDate ? dueDate : null,
      });
      setTitle("");
      setDescription("");
      setPriority("medium");
      setStatus("todo");
      setSelectedMemberIds([]);
      setMemberSearch("");
      setDueDate("");
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to create task");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Drawer
      open={isOpen}
      onClose={onClose}
      title="New Deliverable"
      subtitle="Assign work to one or multiple NexusForge members."
      footer={
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="nf-btn-secondary">
            Cancel
          </button>
          <button
            type="submit"
            form="create-task-form"
            disabled={loading}
            className="nf-btn-primary"
          >
            {loading ? (
              <span>Saving…</span>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>Create Task</span>
              </>
            )}
          </button>
        </div>
      }
    >
      <form id="create-task-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-pastel-rose-border bg-pastel-rose-bg p-3 text-xs text-pastel-rose-ink">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="task-title" className="mb-1 block text-xs font-medium text-ink-2">
            Title
          </label>
          <input
            id="task-title"
            type="text"
            placeholder="e.g., Ship NexusForge case study landing flow"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="nf-input"
          />
        </div>

        <div>
          <label htmlFor="task-desc" className="mb-1 block text-xs font-medium text-ink-2">
            Description
          </label>
          <textarea
            id="task-desc"
            rows={3}
            placeholder="Requirements, links, or delivery expectations…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="nf-input resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="task-priority" className="mb-1 block text-xs font-medium text-ink-2">
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="nf-input"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <div>
            <label htmlFor="task-status" className="mb-1 block text-xs font-medium text-ink-2">
              Initial column
            </label>
            <select
              id="task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="nf-input"
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="done">Done</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="task-due" className="mb-1 block text-xs font-medium text-ink-2">
            Due date
          </label>
          <input
            id="task-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="nf-input"
          />
        </div>

        <div className="border-t border-hairline pt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-ink-2">
              <Users className="h-3.5 w-3.5" />
              Assignees
            </span>
            <span className="font-mono text-[11px] text-ink-muted tabular-nums">
              {selectedMemberIds.length > 0 ? `${selectedMemberIds.length} selected` : "Optional"}
            </span>
          </div>

          {selectedMembers.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {selectedMembers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMember(m.id)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-pastel-lavender-border bg-pastel-lavender-bg px-2 py-0.5 text-[11px] font-medium text-pastel-lavender-ink"
                >
                  <span>{m.name}</span>
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          )}

          {teamMembers.length === 0 ? (
            <p className="rounded-lg border border-hairline bg-surface p-3 text-xs text-ink-muted">
              No team members loaded yet.
            </p>
          ) : (
            <div className="rounded-lg border border-hairline bg-surface overflow-hidden">
              {teamMembers.length > 5 && (
                <div className="relative border-b border-hairline bg-surface-elevated">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Filter team…"
                    className="w-full bg-transparent py-2 pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus:outline-none"
                  />
                </div>
              )}

              <div className="max-h-48 divide-y divide-hairline overflow-y-auto">
                {filteredMembers.length === 0 ? (
                  <p className="px-3 py-3 text-center text-[11px] text-ink-muted">
                    No matching team member.
                  </p>
                ) : (
                  filteredMembers.map((m) => {
                    const isSelected = selectedMemberIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleMember(m.id)}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
                          isSelected
                            ? "bg-pastel-lavender-bg text-ink"
                            : "hover:bg-surface-elevated"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-pastel-lavender-border bg-pastel-lavender-bg text-[10px] font-semibold text-pastel-lavender-ink">
                            {m.avatar_initials}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-ink truncate">{m.name}</p>
                            <p className="text-[11px] text-ink-muted truncate">{m.role}</p>
                          </div>
                        </div>

                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            isSelected
                              ? "border-pastel-lavender-ink bg-pastel-lavender-ink text-white dark:text-canvas"
                              : "border-hairline-strong bg-surface-elevated"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </form>
    </Drawer>
  );
};
