import { Task, TeamMember } from "./types";

/**
 * Returns a deduplicated list of member IDs assigned to a task,
 * combining `assigned_to_ids` and legacy `assigned_to`.
 */
export function getTaskAssigneeIds(task: Partial<Task>): string[] {
  const ids = new Set<string>();
  if (Array.isArray(task.assigned_to_ids)) {
    for (const id of task.assigned_to_ids) {
      if (typeof id === "string" && id.trim()) {
        ids.add(id.trim());
      }
    }
  }
  if (typeof task.assigned_to === "string" && task.assigned_to.trim()) {
    ids.add(task.assigned_to.trim());
  }
  return Array.from(ids);
}

/**
 * Resolves full `TeamMember` objects for all assignees of a task.
 */
export function getTaskAssignees(task: Partial<Task>, teamMembers: TeamMember[] = []): TeamMember[] {
  const byId = new Map<string, TeamMember>();
  for (const m of teamMembers) {
    byId.set(m.id, m);
  }
  if (Array.isArray(task.assigned_members)) {
    for (const m of task.assigned_members) {
      if (m?.id && !byId.has(m.id)) byId.set(m.id, m);
    }
  }
  if (task.assigned_member?.id && !byId.has(task.assigned_member.id)) {
    byId.set(task.assigned_member.id, task.assigned_member);
  }

  const ids = getTaskAssigneeIds(task);
  const resolved: TeamMember[] = [];
  for (const id of ids) {
    const member = byId.get(id);
    if (member) resolved.push(member);
  }

  if (resolved.length === 0 && Array.isArray(task.assigned_members) && task.assigned_members.length > 0) {
    return task.assigned_members;
  }
  if (resolved.length === 0 && task.assigned_member) {
    return [task.assigned_member];
  }
  return resolved;
}

/**
 * Hydrates normalized `assigned_to_ids`, `assigned_member`, and `assigned_members` onto a task.
 */
export function hydrateTaskAssignees(task: Task, teamMembers: TeamMember[] = []): Task {
  const assigneeIds = getTaskAssigneeIds(task);
  const assignees = getTaskAssignees(task, teamMembers);
  return {
    ...task,
    assigned_to: task.assigned_to || assigneeIds[0] || null,
    assigned_to_ids: assigneeIds,
    assigned_member: task.assigned_member || assignees[0] || null,
    assigned_members: assignees,
  };
}
