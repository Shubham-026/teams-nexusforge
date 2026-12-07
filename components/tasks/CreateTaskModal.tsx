"use client";

import React, { useState } from "react";
import { Task, TaskPriority, TaskStatus, TeamMember } from "@/lib/types";
import { X, Plus, AlertCircle, Users, Check, Search } from "lucide-react";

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

  if (!isOpen) return null;

  const toggleMember = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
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

  const selectedMembers = teamMembers.filter((m) =>
    selectedMemberIds.includes(m.id)
  );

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
      // reset form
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
<<<<<<< HEAD
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm transition-all duration-300">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-lg border border-pastel-lavender-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-soft-lg transition-all duration-300">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-neutral-800">
          <div>
            <h3 className="text-base font-semibold text-slate-800 dark:text-white">Create New Team Task</h3>
            <p className="text-xs text-slate-400 dark:text-neutral-500">Assign work items to one or multiple NexusForge team members</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-slate-500 dark:text-neutral-400 transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-peach-50 hover:text-pastel-peach-500"
=======
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 dark:bg-carbon-950/70 p-3 sm:p-4 backdrop-blur-sm transition-all duration-300">
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-lg border border-pastel-lavender-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-6 shadow-soft-lg transition-all duration-300">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-carbon-800">
          <div>
            <h3 className="text-base font-semibold text-slate-800 dark:text-carbon-100">Create New Team Task</h3>
            <p className="text-xs text-slate-400 dark:text-carbon-500">Assign work items to NexusForge team members</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 text-slate-500 dark:text-carbon-400 transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-peach-50 dark:hover:bg-pastel-peach-500/20 hover:text-pastel-peach-500 dark:hover:text-pastel-peach-300"
>>>>>>> main
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-md border border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/15 p-3 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
<<<<<<< HEAD
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
            <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
              Task Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Design 3D particle hero for agency landing page"
<<<<<<< HEAD
              className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-sm text-slate-800 dark:text-neutral-100 placeholder-slate-400 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100"
=======
              className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-sm text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
            />
          </div>

          <div>
<<<<<<< HEAD
            <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
            <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed specifications, deliverables, and guidelines..."
<<<<<<< HEAD
              className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-sm text-slate-800 dark:text-neutral-100 placeholder-slate-400 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
              className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-sm text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
<<<<<<< HEAD
                className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-xs text-slate-800 dark:text-neutral-100 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100"
=======
                className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-sm text-slate-800 dark:text-carbon-100 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
              >
                <option value="low">Low (Mint)</option>
                <option value="medium">Medium (Sky)</option>
                <option value="high">High (Peach)</option>
                <option value="urgent">Urgent (Coral)</option>
              </select>
            </div>

            <div>
<<<<<<< HEAD
              <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
              <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                Initial Column
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
<<<<<<< HEAD
                className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-xs text-slate-800 dark:text-neutral-100 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100"
=======
                className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-sm text-slate-800 dark:text-carbon-100 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
              </select>
            </div>
<<<<<<< HEAD

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
                Assignee
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-sm text-slate-800 dark:text-carbon-100 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
              >
                <option value="">Unassigned</option>
                {teamMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
<<<<<<< HEAD
                className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-xs text-slate-800 dark:text-neutral-100 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100"
              />
            </div>
          </div>

          {/* Multi-Member Assignees Picker */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-neutral-300">
                <Users className="h-3.5 w-3.5 text-pastel-lavender-500" />
                <span>Assignees</span>
                <span className="rounded border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/40 px-1.5 py-0.5 text-[10px] font-semibold text-pastel-lavender-500">
                  {selectedMemberIds.length === 0
                    ? "Unassigned"
                    : `${selectedMemberIds.length} selected`}
                </span>
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                {teamMembers.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedMemberIds(
                        selectedMemberIds.length === teamMembers.length
                          ? []
                          : teamMembers.map((m) => m.id)
                      )
                    }
                    className="font-medium text-pastel-lavender-500 hover:underline"
                  >
                    {selectedMemberIds.length === teamMembers.length
                      ? "Clear all"
                      : "Select all"}
                  </button>
                )}
              </div>
            </div>

            {/* Selected member chips */}
            {selectedMembers.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {selectedMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => toggleMember(member.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/60 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/40 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-neutral-200 transition-colors hover:border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    title="Click to unassign"
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-sm bg-pastel-lavender-200 dark:bg-pastel-lavender-800 text-[9px] font-bold text-pastel-lavender-600 dark:text-pastel-lavender-200">
                      {member.avatar_initials}
                    </span>
                    <span>{member.name}</span>
                    <X className="h-3 w-3 text-slate-400" />
                  </button>
                ))}
              </div>
            )}

            <div className="rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50/50 dark:bg-neutral-800/40 overflow-hidden">
              {teamMembers.length > 4 && (
                <div className="relative border-b border-slate-200/80 dark:border-neutral-700 bg-white dark:bg-neutral-800">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Filter team members..."
                    className="w-full bg-transparent pl-8 pr-3 py-2 text-xs text-slate-700 dark:text-neutral-200 placeholder-slate-400 focus:outline-none"
                  />
                </div>
              )}

              <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-neutral-700/60">
                {filteredMembers.length === 0 ? (
                  <div className="py-4 text-center text-xs text-slate-400">
                    No matching team members
                  </div>
                ) : (
                  filteredMembers.map((member) => {
                    const isSelected = selectedMemberIds.includes(member.id);
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => toggleMember(member.id)}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                          isSelected
                            ? "bg-pastel-lavender-50/90 dark:bg-pastel-lavender-950/30"
                            : "hover:bg-white dark:hover:bg-neutral-800/80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/60 bg-pastel-lavender-100 dark:bg-pastel-lavender-950/50 text-[10px] font-bold text-pastel-lavender-500">
                            {member.avatar_initials}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 dark:text-neutral-100 truncate">
                              {member.name}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {member.role}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            isSelected
                              ? "border-pastel-lavender-500 bg-pastel-lavender-500 text-white"
                              : "border-slate-300 dark:border-neutral-600 bg-white dark:bg-neutral-800"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
=======
                className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-sm text-slate-800 dark:text-carbon-100 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
              >
              </input>
>>>>>>> main
            </div>
          </div>

          {/* Action buttons */}
<<<<<<< HEAD
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 py-2 text-xs font-medium text-slate-600 dark:text-neutral-300 transition-all duration-300 hover:scale-[1.02] hover:bg-slate-50 dark:hover:bg-neutral-700"
=======
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-carbon-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 px-4 py-2 text-xs font-medium text-slate-600 dark:text-carbon-300 transition-all duration-300 hover:scale-[1.02] hover:bg-slate-50 dark:hover:bg-carbon-700"
>>>>>>> main
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 rounded-md border border-pastel-lavender-300 dark:border-pastel-lavender-400/50 bg-pastel-lavender-500 px-4 py-2 text-xs font-semibold text-white shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-lavender-400 hover:shadow-soft-md disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>{loading ? "Creating..." : "Create Task"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

